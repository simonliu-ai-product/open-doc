import { describe, expect, it, vi } from 'vitest';
import type { ProviderEvent } from '../provider.ts';
import {
  type AcpConfigOption,
  AcpConnection,
  AcpError,
  collectAgyModels,
  configChoices,
  createAgyMapper,
  decidePermission,
  findConfig,
} from './agy.ts';

const CWD = '/ws';

function wire() {
  const sent: Record<string, unknown>[] = [];
  const notes: [string, unknown][] = [];
  const conn = new AcpConnection(
    (line) => sent.push(JSON.parse(line)),
    (method, params) => notes.push([method, params]),
    async (method) => {
      if (method === 'echo') return { ok: true };
      throw new AcpError('nope', -32601);
    },
  );
  return { conn, sent, notes };
}

describe('AcpConnection', () => {
  it('matches responses to requests across split chunks', async () => {
    const { conn, sent } = wire();
    const pending = conn.request<{ v: number }>('initialize', {});
    expect(sent[0]).toMatchObject({ jsonrpc: '2.0', id: 1, method: 'initialize' });
    const line = JSON.stringify({ jsonrpc: '2.0', id: 1, result: { v: 7 } });
    conn.receive(line.slice(0, 10));
    conn.receive(`${line.slice(10)}\n`);
    await expect(pending).resolves.toEqual({ v: 7 });
  });

  it('rejects with the agent error code', async () => {
    const { conn } = wire();
    const pending = conn.request('session/new', {});
    conn.receive(`${JSON.stringify({ id: 1, error: { code: -32000, message: 'auth' } })}\n`);
    await expect(pending).rejects.toMatchObject({ code: -32000, message: 'auth' });
  });

  it('passes notifications on and answers requests from the agent', async () => {
    const { conn, sent, notes } = wire();
    conn.receive(`${JSON.stringify({ method: 'session/update', params: { a: 1 } })}\n`);
    conn.receive(`${JSON.stringify({ id: 9, method: 'echo', params: {} })}\n`);
    conn.receive(`${JSON.stringify({ id: 10, method: 'fs/read_text_file', params: {} })}\n`);
    await new Promise((r) => setTimeout(r, 0));
    expect(notes).toEqual([['session/update', { a: 1 }]]);
    expect(sent).toContainEqual({ jsonrpc: '2.0', id: 9, result: { ok: true } });
    expect(sent).toContainEqual({
      jsonrpc: '2.0',
      id: 10,
      error: { code: -32601, message: 'nope' },
    });
  });

  it('fails what is pending when the process closes, and ignores junk lines', async () => {
    const { conn } = wire();
    const pending = conn.request('session/prompt', {});
    conn.receive('not json\n');
    conn.close(new Error('agy acp exited'));
    await expect(pending).rejects.toThrow('agy acp exited');
    await expect(conn.request('x', {})).rejects.toThrow('agy acp exited');
  });
});

describe('createAgyMapper', () => {
  it('gives each turn its own text ids', () => {
    const ids: string[] = [];
    for (const prefix of [undefined, undefined]) {
      const mapper = createAgyMapper(
        (e) => e.type === 'text-start' && ids.push(e.id),
        CWD,
        ...(prefix ? [prefix] : []),
      );
      mapper.handle({ sessionUpdate: 'agent_message_chunk', content: { type: 'text', text: 'x' } });
    }
    expect(ids).toHaveLength(2);
    expect(ids[0]).not.toBe(ids[1]);
  });

  function run(updates: Record<string, unknown>[]) {
    const events: ProviderEvent[] = [];
    const mapper = createAgyMapper((e) => events.push(e), CWD, 'agy-t');
    for (const u of updates) mapper.handle(u);
    mapper.finish();
    return events;
  }

  it('streams text, closes it at a tool call, and maps the tool', () => {
    const events = run([
      { sessionUpdate: 'agent_message_chunk', content: { type: 'text', text: 'Look' } },
      { sessionUpdate: 'agent_message_chunk', content: { type: 'text', text: 'ing.' } },
      {
        sessionUpdate: 'tool_call',
        toolCallId: 'c1',
        name: 'edit_file',
        kind: 'edit',
        status: 'in_progress',
        locations: [{ path: '/ws/docs/a/index.tsx' }],
      },
      { sessionUpdate: 'tool_call_update', toolCallId: 'c1', status: 'pending' },
      { sessionUpdate: 'tool_call_update', toolCallId: 'c1', status: 'completed' },
      { sessionUpdate: 'agent_message_chunk', content: { type: 'text', text: 'Done.' } },
      { sessionUpdate: 'usage_update', used: 10 },
    ]);
    expect(events).toEqual([
      { type: 'text-start', id: 'agy-t-text-1' },
      { type: 'text-delta', id: 'agy-t-text-1', text: 'Look' },
      { type: 'text-delta', id: 'agy-t-text-1', text: 'ing.' },
      { type: 'text-end', id: 'agy-t-text-1', text: 'Looking.' },
      {
        type: 'tool-start',
        id: 'c1',
        name: 'edit_file',
        title: 'Edit',
        detail: 'docs/a/index.tsx',
      },
      { type: 'tool-end', id: 'c1', ok: true },
      { type: 'text-start', id: 'agy-t-text-2' },
      { type: 'text-delta', id: 'agy-t-text-2', text: 'Done.' },
      { type: 'text-end', id: 'agy-t-text-2', text: 'Done.' },
    ]);
  });

  it('shows a command and ends an unfinished tool as failed', () => {
    const events = run([
      {
        sessionUpdate: 'tool_call',
        toolCallId: 'c2',
        name: 'run_command',
        kind: 'execute',
        rawInput: { CommandLine: 'npx open-doc check a' },
      },
    ]);
    expect(events).toEqual([
      {
        type: 'tool-start',
        id: 'c2',
        name: 'run_command',
        title: 'Run command',
        detail: 'npx open-doc check a',
      },
      { type: 'tool-end', id: 'c2', ok: false },
    ]);
  });

  it('turns a final questions block into questions', () => {
    const block =
      '<open-doc-questions>[{"header":"Length","question":"How long?","multiSelect":false,"options":[{"label":"Short"},{"label":"Long"}]}]</open-doc-questions>';
    const events = run([
      {
        sessionUpdate: 'agent_message_chunk',
        content: { type: 'text', text: `A few questions.\n${block}` },
      },
    ]);
    const end = events.find((e) => e.type === 'text-end');
    expect(end).toMatchObject({ text: 'A few questions.' });
    expect(events.at(-1)).toMatchObject({
      type: 'questions',
      questions: [{ header: 'Length', question: 'How long?' }],
    });
  });
});

describe('decidePermission', () => {
  const options = [
    { optionId: 'allow', kind: 'allow_once' },
    { optionId: 'deny', kind: 'reject_once' },
  ];
  const base = { cwd: CWD, writableRoots: ['/ws/docs', '/ws/assets'] };

  it('allows an edit inside the writable folders without asking', async () => {
    const requestPermission = vi.fn();
    const out = await decidePermission(
      { options, toolCall: { kind: 'edit', locations: [{ path: '/ws/docs/a/index.tsx' }] } },
      { ...base, requestPermission, signal: new AbortController().signal },
    );
    expect(out).toEqual({ outcome: { outcome: 'selected', optionId: 'allow' } });
    expect(requestPermission).not.toHaveBeenCalled();
  });

  it('asks for an edit elsewhere and for a command, and passes on a denial', async () => {
    const requestPermission = vi.fn().mockResolvedValue(false);
    const out = await decidePermission(
      { options, toolCall: { kind: 'edit', locations: [{ path: '/ws/package.json' }] } },
      { ...base, requestPermission, signal: new AbortController().signal },
    );
    expect(out).toEqual({ outcome: { outcome: 'selected', optionId: 'deny' } });
    expect(requestPermission).toHaveBeenCalledWith({
      tool: 'edit',
      title: 'Edit',
      detail: 'package.json',
    });

    requestPermission.mockResolvedValue(true);
    const cmd = await decidePermission(
      {
        options,
        toolCall: { name: 'run_command', kind: 'execute', rawInput: { CommandLine: 'ls' } },
      },
      { ...base, requestPermission, signal: new AbortController().signal },
    );
    expect(cmd).toEqual({ outcome: { outcome: 'selected', optionId: 'allow' } });
  });

  it('cancels once the turn is stopped', async () => {
    const ac = new AbortController();
    ac.abort();
    const out = await decidePermission(
      { options, toolCall: { kind: 'edit', locations: [{ path: '/ws/docs/a.tsx' }] } },
      { ...base, requestPermission: vi.fn(), signal: ac.signal },
    );
    expect(out).toEqual({ outcome: { outcome: 'cancelled' } });
  });
});

const select = (category: string, current: string, values: [string, string][]) =>
  ({
    id: category,
    category,
    type: 'select',
    currentValue: current,
    options: values.map(([value, name]) => ({ value, name })),
  }) satisfies AcpConfigOption;

describe('session settings', () => {
  it('finds a setting by category and flattens grouped choices', () => {
    const configs: AcpConfigOption[] = [
      {
        id: 'm',
        category: 'model',
        options: [{ group: 'g', name: 'G', options: [{ value: 'a', name: 'A' }] }, { value: 'b' }],
      },
    ];
    expect(configChoices(findConfig(configs, 'model'))).toEqual([
      { value: 'a', name: 'A' },
      { value: 'b', name: 'b' },
    ]);
    expect(findConfig(configs, 'thought_level')).toBeNull();
  });
});

describe('collectAgyModels', () => {
  it('lists each model with the levels it offers once picked, then closes the session', async () => {
    const models = select('model', 'neon', [
      ['neon', 'Gemini 4 Neon'],
      ['opus', 'Claude Opus 5.5'],
      ['orch', 'Orchestrator (Carbon)'],
    ]);
    const levels: Record<string, AcpConfigOption[]> = {
      neon: [
        models,
        select('thought_level', 'high', [
          ['low', 'Low'],
          ['high', 'High'],
          ['xhigh', 'Extra'],
        ]),
      ],
      opus: [
        models,
        select('thought_level', 'high', [
          ['low', 'Low'],
          ['high', 'High'],
        ]),
      ],
      orch: [models],
    };
    const calls: string[] = [];
    const request = vi.fn(async (method: string, params: unknown) => {
      calls.push(method);
      if (method === 'session/new') return { sessionId: 's1', configOptions: levels.neon };
      if (method === 'session/set_config_option') {
        return { configOptions: levels[(params as { value: string }).value] };
      }
      return {};
    }) as unknown as Parameters<typeof collectAgyModels>[0];
    expect(await collectAgyModels(request, '/tmp')).toEqual([
      { id: 'neon', label: 'Gemini 4 Neon', efforts: ['low', 'high', 'xhigh'] },
      { id: 'opus', label: 'Claude Opus 5.5', efforts: ['low', 'high'] },
      { id: 'orch', label: 'Orchestrator (Carbon)', efforts: [] },
    ]);
    expect(calls.at(-1)).toBe('session/close');
  });

  it('keeps the starting levels for the starting model when picking answers nothing', async () => {
    const models = select('model', 'neon', [
      ['neon', 'Neon'],
      ['opus', 'Opus'],
    ]);
    const request = (async (method: string) =>
      method === 'session/new'
        ? {
            sessionId: 's1',
            configOptions: [models, select('thought_level', 'high', [['high', 'High']])],
          }
        : {}) as unknown as Parameters<typeof collectAgyModels>[0];
    expect(await collectAgyModels(request, '/tmp')).toEqual([
      { id: 'neon', label: 'Neon', efforts: ['high'] },
      { id: 'opus', label: 'Opus', efforts: [] },
    ]);
  });
});
