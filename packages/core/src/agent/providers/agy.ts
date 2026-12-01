import { type ChildProcess, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import { hasConsent } from '../consent.ts';
import { findOnPath } from '../detect.ts';
import { extractQuestionBlock, TEXT_QUESTIONS_INSTRUCTION } from '../prompt.ts';
import {
  type AgentProvider,
  clipDetail,
  isInsideRoots,
  type PermissionRequest,
  type ProviderEvent,
  type ProviderRunOptions,
  relativeToCwd,
} from '../provider.ts';
import { type AgentModelOption, isAgentEffort } from '../types.ts';

// The Antigravity CLI over the Agent Client Protocol (`agy acp`): the unmodified
// harness, signed in by the CLI itself, which Antigravity's terms allow another
// tool to drive. open-doc never reads the CLI's credentials.
export const AGY_CONSENT_VERSION = '2026-12-01';

const IS_WINDOWS = process.platform === 'win32';
const ACP_PROTOCOL_VERSION = 1;
const CANCEL_GRACE_MS = 3000;
const MODELS_TIMEOUT_MS = 20_000;
const STDERR_KEEP = 4000;

const DEFAULT_MODEL: AgentModelOption = { id: '', label: 'Default', efforts: [] };

const INITIALIZE_PARAMS = {
  protocolVersion: ACP_PROTOCOL_VERSION,
  clientCapabilities: {
    fs: { readTextFile: false, writeTextFile: false },
    terminal: false,
  },
  clientInfo: { name: 'open-doc', version: '1' },
};

type JsonRpcMessage = {
  jsonrpc?: string;
  id?: number | string | null;
  method?: string;
  params?: unknown;
  result?: unknown;
  error?: { code?: number; message?: string; data?: unknown };
};

type RequestHandler = (method: string, params: unknown) => Promise<unknown>;

export class AcpError extends Error {
  constructor(
    message: string,
    readonly code: number | null,
  ) {
    super(message);
    this.name = 'AcpError';
  }
}

/** JSON-RPC 2.0 over newline-delimited JSON, the transport ACP uses on stdio. */
export class AcpConnection {
  private nextId = 0;
  private buffer = '';
  private readonly pending = new Map<
    number,
    { resolve: (v: unknown) => void; reject: (e: Error) => void }
  >();
  private closedError: Error | null = null;

  constructor(
    private readonly write: (line: string) => void,
    private readonly onNotification: (method: string, params: unknown) => void,
    private readonly onRequest: RequestHandler,
  ) {}

  receive(chunk: string): void {
    this.buffer += chunk;
    let newline = this.buffer.indexOf('\n');
    while (newline >= 0) {
      const line = this.buffer.slice(0, newline).trim();
      this.buffer = this.buffer.slice(newline + 1);
      if (line) this.dispatch(line);
      newline = this.buffer.indexOf('\n');
    }
  }

  request<T>(method: string, params: unknown): Promise<T> {
    if (this.closedError) return Promise.reject(this.closedError);
    const id = ++this.nextId;
    return new Promise<T>((resolve, reject) => {
      this.pending.set(id, { resolve: resolve as (v: unknown) => void, reject });
      this.send({ jsonrpc: '2.0', id, method, params });
    });
  }

  notify(method: string, params: unknown): void {
    if (!this.closedError) this.send({ jsonrpc: '2.0', method, params });
  }

  close(error: Error): void {
    if (this.closedError) return;
    this.closedError = error;
    for (const p of this.pending.values()) p.reject(error);
    this.pending.clear();
  }

  private send(message: JsonRpcMessage): void {
    this.write(`${JSON.stringify(message)}\n`);
  }

  private dispatch(line: string): void {
    let message: JsonRpcMessage;
    try {
      message = JSON.parse(line) as JsonRpcMessage;
    } catch {
      return;
    }
    if (!message || typeof message !== 'object') return;
    const { id, method } = message;
    if (typeof method === 'string') {
      if (id === undefined || id === null) {
        this.onNotification(method, message.params);
        return;
      }
      this.onRequest(method, message.params).then(
        (result) => this.send({ jsonrpc: '2.0', id, result: result ?? null }),
        (err: unknown) =>
          this.send({
            jsonrpc: '2.0',
            id,
            error: {
              code: err instanceof AcpError && err.code !== null ? err.code : -32603,
              message: err instanceof Error ? err.message : String(err),
            },
          }),
      );
      return;
    }
    if (typeof id !== 'number') return;
    const waiting = this.pending.get(id);
    if (!waiting) return;
    this.pending.delete(id);
    if (message.error) {
      waiting.reject(
        new AcpError(message.error.message ?? 'Request failed', message.error.code ?? null),
      );
    } else {
      waiting.resolve(message.result);
    }
  }
}

type AcpToolCall = {
  toolCallId?: string;
  name?: string;
  kind?: string;
  title?: string;
  status?: string;
  locations?: { path?: string }[];
  rawInput?: Record<string, unknown>;
};

type AcpUpdate = AcpToolCall & {
  sessionUpdate?: string;
  content?: { type?: string; text?: string } | unknown[];
};

const KIND_TITLES: Record<string, string> = {
  read: 'Read file',
  edit: 'Edit',
  delete: 'Delete',
  move: 'Move',
  search: 'Search',
  execute: 'Run command',
  fetch: 'Fetch',
  think: 'Think',
};

export function describeToolCall(
  call: AcpToolCall,
  cwd: string,
): { name: string; title: string; detail: string | null } {
  const name = call.name || call.kind || 'tool';
  const title = (call.kind && KIND_TITLES[call.kind]) || call.title || name;
  const input = call.rawInput ?? {};
  const command = input.CommandLine ?? input.command ?? input.Command;
  const paths = (call.locations ?? [])
    .map((l) => relativeToCwd(cwd, l.path))
    .filter((p): p is string => p !== null);
  const detail =
    typeof command === 'string'
      ? clipDetail(command)
      : paths.length > 0
        ? clipDetail(paths.join(', '))
        : clipDetail(input.Query ?? input.query ?? input.Url ?? input.url ?? null);
  return { name, title, detail };
}

/**
 * Turns `session/update` notifications into panel events. Message chunks stream
 * as one text item until a tool call or the end of the turn closes it; the last
 * reply is checked for an `<open-doc-questions>` block.
 */
let turnSeq = 0;

// Text ids must not repeat across turns or restarts: the transcript keys items by id.
export function createAgyMapper(
  emit: (event: ProviderEvent) => void,
  cwd: string,
  idPrefix = `agy-${Date.now().toString(36)}-${++turnSeq}`,
) {
  let textId: string | null = null;
  let text = '';
  let textCount = 0;
  const started = new Set<string>();
  const ended = new Set<string>();

  const closeText = (final: boolean) => {
    if (!textId) return;
    const asked = final ? extractQuestionBlock(text) : null;
    emit({ type: 'text-end', id: textId, text: asked ? asked.text : text });
    if (asked) emit({ type: 'questions', questions: asked.questions });
    textId = null;
    text = '';
  };

  const tool = (call: AcpToolCall) => {
    const id = call.toolCallId;
    if (!id) return;
    if (!started.has(id)) {
      closeText(false);
      started.add(id);
      emit({ type: 'tool-start', id, ...describeToolCall(call, cwd) });
    }
    if ((call.status === 'completed' || call.status === 'failed') && !ended.has(id)) {
      ended.add(id);
      emit({ type: 'tool-end', id, ok: call.status === 'completed' });
    }
  };

  return {
    handle(update: AcpUpdate): void {
      if (!update || typeof update !== 'object') return;
      switch (update.sessionUpdate) {
        case 'agent_message_chunk': {
          const content = update.content as { type?: string; text?: string } | undefined;
          if (content?.type !== 'text' || typeof content.text !== 'string' || !content.text) return;
          if (!textId) {
            textId = `${idPrefix}-text-${++textCount}`;
            emit({ type: 'text-start', id: textId });
          }
          text += content.text;
          emit({ type: 'text-delta', id: textId, text: content.text });
          return;
        }
        case 'tool_call':
        case 'tool_call_update':
          tool(update);
          return;
        default:
          return;
      }
    },
    finish(): void {
      closeText(true);
      for (const id of started) {
        if (!ended.has(id)) emit({ type: 'tool-end', id, ok: false });
      }
    },
  };
}

type PermissionOption = { optionId?: string; kind?: string };

/**
 * An edit whose every file lies in the document and asset folders goes ahead;
 * anything else (a command, a file elsewhere) is put to the person.
 */
export async function decidePermission(
  params: { toolCall?: AcpToolCall; options?: PermissionOption[] },
  opts: Pick<ProviderRunOptions, 'cwd' | 'writableRoots' | 'requestPermission'> & {
    signal: AbortSignal;
  },
): Promise<{ outcome: { outcome: 'selected'; optionId: string } | { outcome: 'cancelled' } }> {
  const options = Array.isArray(params.options) ? params.options : [];
  const pick = (prefix: string) =>
    options.find((o) => o.kind === `${prefix}_once`) ??
    options.find((o) => typeof o.kind === 'string' && o.kind.startsWith(prefix));
  const allow = pick('allow');
  const reject = pick('reject');
  if (opts.signal.aborted || !allow?.optionId) return { outcome: { outcome: 'cancelled' } };

  const call = params.toolCall ?? {};
  const files = (call.locations ?? []).map((l) => l.path);
  const inRoots =
    call.kind === 'edit' &&
    files.length > 0 &&
    files.every((f) => isInsideRoots(opts.cwd, f, opts.writableRoots));
  const request: PermissionRequest = {
    tool: call.name || call.kind || 'tool',
    ...(({ title, detail }) => ({ title, detail }))(describeToolCall(call, opts.cwd)),
  };
  const allowed = inRoots || (await opts.requestPermission(request));
  if (opts.signal.aborted) return { outcome: { outcome: 'cancelled' } };
  if (allowed) return { outcome: { outcome: 'selected', optionId: allow.optionId } };
  return reject?.optionId
    ? { outcome: { outcome: 'selected', optionId: reject.optionId } }
    : { outcome: { outcome: 'cancelled' } };
}

type AcpConfigValue = { value?: string; name?: string };
type AcpConfigChoice = AcpConfigValue & { group?: string; options?: AcpConfigValue[] };

export type AcpConfigOption = {
  id?: string;
  name?: string;
  category?: string;
  type?: string;
  currentValue?: string;
  options?: AcpConfigChoice[];
};

type SessionResult = { sessionId?: string; configOptions?: AcpConfigOption[] };

type Request = <T>(method: string, params: unknown) => Promise<T>;

/** A session setting by what it is for (ACP's `category`), else by its id. */
export function findConfig(
  configs: AcpConfigOption[] | null | undefined,
  category: string,
): AcpConfigOption | null {
  const list = configs ?? [];
  return list.find((c) => c.category === category) ?? list.find((c) => c.id === category) ?? null;
}

/** The choices of a select setting, with ACP's groups flattened. */
export function configChoices(config: AcpConfigOption | null): { value: string; name: string }[] {
  const out: { value: string; name: string }[] = [];
  for (const choice of config?.options ?? []) {
    for (const item of Array.isArray(choice.options) ? choice.options : [choice]) {
      if (typeof item.value !== 'string' || !item.value) continue;
      out.push({ value: item.value, name: item.name?.trim() || item.value });
    }
  }
  return out;
}

/**
 * The models and their thinking levels, as `agy acp` reports them: a session
 * lists its models, and each model, once picked, lists its own levels. Only
 * settings change; nothing is sent to a model.
 */
export async function collectAgyModels(request: Request, cwd: string): Promise<AgentModelOption[]> {
  await request('initialize', INITIALIZE_PARAMS);
  const session = await request<SessionResult>('session/new', { cwd, mcpServers: [] });
  const sessionId = session?.sessionId;
  const modelConfig = findConfig(session?.configOptions, 'model');
  if (!sessionId || !modelConfig?.id) return [];
  const models: AgentModelOption[] = [];
  for (const choice of configChoices(modelConfig)) {
    const picked = await request<SessionResult>('session/set_config_option', {
      sessionId,
      configId: modelConfig.id,
      value: choice.value,
    }).catch(() => null);
    // An agent that does not answer with its settings: the levels it listed at
    // the start belong to the model it started on.
    const configs =
      picked?.configOptions ??
      (choice.value === modelConfig.currentValue ? session.configOptions : undefined);
    const efforts = configChoices(findConfig(configs, 'thought_level'))
      .map((level) => level.value)
      .filter(isAgentEffort);
    models.push({ id: choice.value, label: choice.name, efforts });
  }
  await request('session/close', { sessionId }).catch(() => {});
  return models;
}

function spawnAgy(file: string, args: string[], cwd: string): ChildProcess {
  return spawn(file, args, {
    cwd,
    stdio: ['pipe', 'pipe', 'pipe'],
    // A .cmd shim runs only through cmd.exe.
    shell: IS_WINDOWS && !file.toLowerCase().endsWith('.exe'),
    windowsHide: true,
  });
}

let modelsCache: Promise<AgentModelOption[]> | null = null;

async function listAgyModels(cli: string): Promise<AgentModelOption[]> {
  // Not the document's folder: this session is only for reading settings.
  const cwd = tmpdir();
  const child = spawnAgy(cli, ['acp'], cwd);
  const conn = new AcpConnection(
    (line) => child.stdin?.write(line),
    () => {},
    async (method) => {
      throw new AcpError(`${method} is not supported`, -32601);
    },
  );
  child.stdout?.setEncoding('utf8');
  child.stdout?.on('data', (c: string) => conn.receive(c));
  child.on('error', (err) => conn.close(err));
  child.on('close', () => conn.close(new Error('agy acp exited')));
  const timer = setTimeout(() => child.kill(), MODELS_TIMEOUT_MS);
  try {
    return await collectAgyModels((method, params) => conn.request(method, params), cwd);
  } finally {
    clearTimeout(timer);
    child.stdin?.end();
    child.kill();
  }
}

function readAgyModels(): Promise<AgentModelOption[]> {
  const cli = findOnPath('agy');
  if (!cli) return Promise.resolve([DEFAULT_MODEL]);
  modelsCache ??= listAgyModels(cli)
    .catch(() => [])
    .then((models) => {
      // Read again next time rather than keep an empty list.
      if (models.length === 0) modelsCache = null;
      return [DEFAULT_MODEL, ...models];
    });
  return modelsCache;
}

function signInMessage(err: unknown): Error {
  if (err instanceof AcpError && (err.code === -32000 || /auth/i.test(err.message))) {
    return new Error(
      'Antigravity is not signed in: run `agy` in a terminal once and sign in, then try again.',
    );
  }
  return err instanceof Error ? err : new Error(String(err));
}

export function createAgyProvider(): AgentProvider {
  return {
    id: 'agy',
    name: 'Antigravity CLI',
    sdkPackage: '',
    cliCommand: 'agy',
    askInstruction: TEXT_QUESTIONS_INSTRUCTION,
    canRewind: false,
    canOpenBrowser: true,
    auth: 'cli',
    consentVersion: AGY_CONSENT_VERSION,
    models: readAgyModels,
    async run(opts: ProviderRunOptions): Promise<void> {
      if (!(await hasConsent(opts.cwd, 'agy', AGY_CONSENT_VERSION))) {
        throw new Error('Accept the Antigravity CLI terms in the agent panel first.');
      }
      const cli = findOnPath('agy');
      if (!cli) throw new Error('The Antigravity CLI (agy) is not on PATH.');

      const started = Date.now();
      const child = spawnAgy(cli, ['acp'], opts.cwd);
      let stderr = '';
      child.stderr?.on('data', (c: Buffer) => {
        stderr = (stderr + c.toString('utf8')).slice(-STDERR_KEEP);
      });

      const mapper = createAgyMapper(opts.emit, opts.cwd);
      let sessionId: string | null = null;
      // `session/load` replays the whole conversation as updates; those are
      // already in the transcript.
      let replaying = false;
      const conn = new AcpConnection(
        (line) => child.stdin?.write(line),
        (method, params) => {
          if (method !== 'session/update' || replaying) return;
          const p = params as { sessionId?: string; update?: AcpUpdate } | null;
          if (p?.update && (!sessionId || p.sessionId === sessionId)) mapper.handle(p.update);
        },
        async (method, params) => {
          if (method === 'session/request_permission') {
            return decidePermission(
              params as { toolCall?: AcpToolCall; options?: PermissionOption[] },
              { ...opts, signal: opts.signal },
            );
          }
          throw new AcpError(`${method} is not supported`, -32601);
        },
      );
      child.stdout?.setEncoding('utf8');
      child.stdout?.on('data', (c: string) => conn.receive(c));
      const exited = new Promise<void>((resolve) => {
        const fail = (reason: string) => {
          conn.close(new Error(stderr.trim() ? `${reason}: ${stderr.trim()}` : reason));
          resolve();
        };
        child.on('error', (err) => fail(err.message));
        child.on('close', (code) => fail(`agy acp exited (code ${code ?? 'null'})`));
      });

      let cancelTimer: NodeJS.Timeout | null = null;
      const onAbort = () => {
        if (sessionId) conn.notify('session/cancel', { sessionId });
        cancelTimer = setTimeout(() => child.kill(), CANCEL_GRACE_MS);
      };
      opts.signal.addEventListener('abort', onAbort, { once: true });

      try {
        const init = await conn
          .request<{ agentCapabilities?: Record<string, unknown> }>('initialize', INITIALIZE_PARAMS)
          .catch((err) => {
            throw signInMessage(err);
          });
        const caps = init?.agentCapabilities ?? {};
        const sessionCaps = (caps.sessionCapabilities ?? {}) as Record<string, unknown>;
        const sessionParams = { cwd: opts.cwd, mcpServers: [] };

        let resumed = false;
        let configs: AcpConfigOption[] | undefined;
        if (opts.resume) {
          try {
            const params = { sessionId: opts.resume, ...sessionParams };
            if (sessionCaps.resume) {
              configs = (await conn.request<SessionResult>('session/resume', params))
                ?.configOptions;
              resumed = true;
            } else if (caps.loadSession) {
              replaying = true;
              configs = (await conn.request<SessionResult>('session/load', params))?.configOptions;
              resumed = true;
            }
          } catch {
            resumed = false;
          } finally {
            replaying = false;
          }
        }
        if (resumed && opts.resume) {
          sessionId = opts.resume;
        } else {
          const created = await conn
            .request<SessionResult>('session/new', sessionParams)
            .catch((err) => {
              throw signInMessage(err);
            });
          if (!created?.sessionId) throw new Error('agy acp did not start a session.');
          sessionId = created.sessionId;
          configs = created.configOptions;
        }
        opts.emit({ type: 'session-id', id: sessionId });

        // The model first: the thinking levels on offer depend on it.
        for (const [category, value] of [
          ['model', opts.model],
          ['thought_level', opts.effort],
        ] as const) {
          if (!value) continue;
          await conn
            .request('session/set_config_option', {
              sessionId,
              configId: findConfig(configs, category)?.id ?? category,
              value,
            })
            .catch(() => {});
        }

        // No system-prompt hook over ACP that every version honours, so the
        // panel preamble rides on the first turn of a session, as with Codex.
        const text = resumed ? opts.prompt : `${opts.systemPromptAppend}\n\n${opts.prompt}`;
        const result = await conn.request<{ stopReason?: string }>('session/prompt', {
          sessionId,
          prompt: [{ type: 'text', text }],
        });
        mapper.finish();
        // A stopped turn is recorded as stopped by the runner, not as finished.
        if (opts.signal.aborted || result?.stopReason === 'cancelled') return;
        if (result?.stopReason === 'refusal') {
          opts.emit({ type: 'error', text: 'Antigravity declined this request.' });
        } else if (
          result?.stopReason === 'max_tokens' ||
          result?.stopReason === 'max_turn_requests'
        ) {
          opts.emit({
            type: 'error',
            text: 'Antigravity stopped at its limit for one turn. Send "continue" to go on.',
          });
        }
        opts.emit({ type: 'result', durationMs: Date.now() - started, costUsd: null });
      } catch (err) {
        mapper.finish();
        if (opts.signal.aborted) return;
        throw err;
      } finally {
        opts.signal.removeEventListener('abort', onAbort);
        if (cancelTimer) clearTimeout(cancelTimer);
        child.stdin?.end();
        child.kill();
        await exited;
      }
    },
  };
}
