import { randomBytes } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import type { ViteDevServer } from 'vite';
import { validateMutationRequest } from '../../http/request-guard.ts';
import {
  createBlankDocument,
  deleteDocument,
  duplicateDocument,
  OpsError,
  renameDocument,
} from '../../ops/documents.ts';
import { exportDocument } from '../../ops/layout.ts';
import { type ApiContext, json, readBody } from './context.ts';
import { announceDocument } from './templates.ts';

// POST   /__docs                a blank document under a placeholder id → { docId }
// PATCH  /__docs/:id            rename the document's meta.title { title }
// POST   /__docs/:id/duplicate  copy the folder to a fresh id { newId? }
// DELETE /__docs/:id            delete the document folder from disk
// POST   /__docs/:id/pdf        the document as a PDF, rendered headless → application/pdf
//
// The work itself lives in `ops/` so the MCP server runs the same code.

export function registerDocRoutes(server: ViteDevServer, ctx: ApiContext): void {
  server.middlewares.use('/__docs', async (req, res, next) => {
    const url = new URL(req.url ?? '/', 'http://local');
    const method = req.method ?? 'GET';

    try {
      const duplicateMatch = url.pathname.match(/^\/([^/]+)\/duplicate$/);
      const pdfMatch = url.pathname.match(/^\/([^/]+)\/pdf$/);

      // For a viewer that cannot print (a frame without allow-modals): the same print
      // pipeline `open-doc export` uses, run in this server's headless browser.
      if (pdfMatch && method === 'POST') {
        const requestCheck = validateMutationRequest(req);
        if (!requestCheck.ok) return json(res, requestCheck.status, { error: requestCheck.error });
        const docId = decodeURIComponent(pdfMatch[1]);
        const origin = server.resolvedUrls?.local?.[0]?.replace(/\/$/, '');
        const outDir = path.join(
          'node_modules',
          '.open-doc',
          'pdf',
          randomBytes(6).toString('hex'),
        );
        try {
          const result = await exportDocument(
            { ...ctx, ...(origin ? { serverOrigin: origin } : {}) },
            docId,
            { format: 'pdf', outDir },
          );
          const bytes = await fs.readFile(path.resolve(ctx.userCwd, result.files[0]));
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/pdf');
          res.setHeader('Cache-Control', 'no-store');
          return res.end(bytes);
        } finally {
          await fs.rm(path.resolve(ctx.userCwd, outDir), { recursive: true, force: true });
        }
      }
      const idMatch = url.pathname.match(/^\/([^/]+)$/);

      if (url.pathname === '/' && method === 'POST') {
        const requestCheck = validateMutationRequest(req);
        if (!requestCheck.ok) return json(res, requestCheck.status, { error: requestCheck.error });
        const result = await createBlankDocument(ctx);
        announceDocument(server, ctx, result.id);
        return json(res, 200, { ok: true, docId: result.id });
      }

      if (duplicateMatch && method === 'POST') {
        const requestCheck = validateMutationRequest(req);
        if (!requestCheck.ok) return json(res, requestCheck.status, { error: requestCheck.error });

        const docId = decodeURIComponent(duplicateMatch[1]);
        const body = (await readBody(req).catch(() => ({}))) as { newId?: unknown };
        const newId = typeof body.newId === 'string' && body.newId !== '' ? body.newId : undefined;
        const result = await duplicateDocument(ctx, docId, newId);
        announceDocument(server, ctx, result.id);
        return json(res, 200, { ok: true, docId: result.id });
      }

      if (idMatch) {
        const docId = decodeURIComponent(idMatch[1]);

        if (method === 'PATCH') {
          const requestCheck = validateMutationRequest(req, { requireJsonBody: true });
          if (!requestCheck.ok) {
            return json(res, requestCheck.status, { error: requestCheck.error });
          }
          const body = (await readBody(req)) as { title?: unknown };
          const result = await renameDocument(ctx, docId, body.title);
          server.watcher.emit('change', `${ctx.docsRoot}/${docId}/index.tsx`);
          return json(res, 200, { ok: true, title: result.title });
        }

        if (method === 'DELETE') {
          const requestCheck = validateMutationRequest(req);
          if (!requestCheck.ok) {
            return json(res, requestCheck.status, { error: requestCheck.error });
          }
          await deleteDocument(ctx, docId);
          server.watcher.emit('unlink', `${ctx.docsRoot}/${docId}/index.tsx`);
          return json(res, 200, { ok: true });
        }
      }

      next();
    } catch (err) {
      if (err instanceof OpsError) return json(res, err.status, { error: err.message });
      json(res, 500, { error: String((err as Error).message ?? err) });
    }
  });
}
