import { expect, test } from '@playwright/test';
import { devServerUrl } from './helpers';

// The flags VS Code gives a webview's frame: no allow-modals (print, confirm),
// no fullscreen, and no clipboard-write permission for what it frames. The page around it
// is another origin, as VS Code's is, so fullscreen and the clipboard are off as there.
const OUTER = devServerUrl.replace('127.0.0.1', 'localhost');
const VSCODE_SANDBOX =
  'allow-scripts allow-same-origin allow-forms allow-pointer-lock allow-downloads';

// Chromium otherwise treats a frame from one loopback name inside another as a local
// network request and blocks it.
test.use({
  launchOptions: { args: ['--disable-features=LocalNetworkAccessChecks'] },
  // As tall as the frame, so a toast at its foot is on screen.
  viewport: { width: 1280, height: 900 },
});

test.describe('the viewer inside an editor webview', () => {
  test.beforeEach(async ({ page }) => {
    await page.route(`${OUTER}/__webview`, (route) =>
      route.fulfill({
        contentType: 'text/html',
        body: `<iframe sandbox="${VSCODE_SANDBOX}" src="${devServerUrl}/d/alpha" style="width:1280px;height:900px;border:0"></iframe>`,
      }),
    );
    await page.goto(`${OUTER}/__webview`);
  });

  test('PDF comes from the dev server when the frame may not print', async ({ page }) => {
    const frame = page.frameLocator('iframe');
    await expect(frame.locator('[data-od-viewer]').getByText('Alpha page one')).toBeVisible({
      timeout: 30_000,
    });
    const download = page.waitForEvent('download', { timeout: 90_000 });
    await frame.getByRole('button', { name: 'Download' }).click();
    await frame.getByRole('menuitem').filter({ hasText: /^PDF/ }).click();
    const file = await download;
    expect(file.suggestedFilename()).toMatch(/\.pdf$/);
    const bytes = await (await file.createReadStream()).toArray();
    expect(Buffer.concat(bytes).subarray(0, 5).toString()).toBe('%PDF-');
  });

  test('no fullscreen button where fullscreen is not allowed', async ({ page }) => {
    const frame = page.frameLocator('iframe');
    await expect(frame.getByRole('button', { name: 'Download' })).toBeVisible({ timeout: 30_000 });
    await expect(frame.getByRole('button', { name: /^Fullscreen/ })).toHaveCount(0);
  });

  test('Copy link copies, or shows the link to copy by hand', async ({ page }) => {
    const frame = page.frameLocator('iframe');
    const copy = frame.getByRole('button', { name: 'Copy link' });
    await expect(copy).toBeVisible({ timeout: 30_000 });
    await copy.click();
    await expect(
      frame
        .getByRole('button', { name: 'Link copied' })
        .or(frame.getByText('Copying is blocked here')),
    ).toBeVisible();
  });
});

test.describe('a host that can open the browser', () => {
  test('offers it when the PDF cannot be made here', async ({ page, context }) => {
    // The host an editor extension puts in the frame, declaring only this capability.
    await context.addInitScript(() => {
      if (window.parent === window) return;
      (window as unknown as { __opened: string[] }).__opened = [];
      window.openxHost = {
        protocol: 1,
        name: 'test host',
        capabilities: ['openInBrowser'],
        openInBrowser: (url: string) => {
          (window as unknown as { __opened: string[] }).__opened.push(url);
          return true;
        },
      };
    });
    await page.route('**/__docs/*/pdf', (route) =>
      route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: '{"error":"no browser"}',
      }),
    );
    await page.route(`${OUTER}/__webview`, (route) =>
      route.fulfill({
        contentType: 'text/html',
        body: `<iframe sandbox="${VSCODE_SANDBOX}" src="${devServerUrl}/d/alpha" style="width:1280px;height:900px;border:0"></iframe>`,
      }),
    );
    await page.goto(`${OUTER}/__webview`);
    const frame = page.frameLocator('iframe');
    await expect(frame.locator('[data-od-viewer]').getByText('Alpha page one')).toBeVisible({
      timeout: 30_000,
    });
    await frame.getByRole('button', { name: 'Download' }).click();
    await frame.getByRole('menuitem').filter({ hasText: /^PDF/ }).click();
    await frame.getByRole('button', { name: 'Open in browser' }).click();
    const inner = page.frames().find((f) => f.url().includes('/d/alpha'));
    expect(
      await inner?.evaluate(() => (window as unknown as { __opened: string[] }).__opened),
    ).toEqual([`${devServerUrl}/d/alpha`]);
  });
});
