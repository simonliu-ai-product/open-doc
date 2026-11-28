/**
 * Confirm and prompt drawn in the page instead of `window.confirm` / `window.prompt`.
 * A sandboxed frame without `allow-modals` (VS Code's webviews, editor panels that
 * frame the viewer) never shows the browser's own boxes: `confirm` answers false and
 * `prompt` null at once, so Delete and Rename silently did nothing there. A `<dialog>`
 * in the DOM works in any frame. Built straight into the DOM, like `toast`, so a
 * caller in an event handler needs no React state; the answer comes back as a promise.
 */

type Labels = { ok: string; cancel: string; destructive?: boolean };

function open(
  build: (dialog: HTMLDialogElement, done: (value: string | null) => void) => void,
): Promise<string | null> {
  if (typeof document === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    const dialog = document.createElement('dialog');
    dialog.className =
      'm-auto w-[min(400px,calc(100vw-32px))] rounded-xl border border-border bg-background p-4 text-foreground text-sm shadow-2xl backdrop:bg-black/40';
    let settled = false;
    const done = (value: string | null) => {
      if (settled) return;
      settled = true;
      if (dialog.open) dialog.close();
      dialog.remove();
      resolve(value);
    };
    // Escape, or the browser closing it: the same as Cancel.
    dialog.addEventListener('cancel', (event) => {
      event.preventDefault();
      done(null);
    });
    dialog.addEventListener('close', () => done(null));
    build(dialog, done);
    document.body.append(dialog);
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    (
      dialog.querySelector('input') ?? dialog.querySelector<HTMLButtonElement>('[data-ok]')
    )?.focus();
  });
}

function buttons(labels: Labels, onOk: () => void, onCancel: () => void): HTMLElement {
  const row = document.createElement('div');
  row.className = 'mt-4 flex justify-end gap-2';
  const cancel = document.createElement('button');
  cancel.type = 'button';
  cancel.className =
    'h-9 rounded-md px-4 text-sm transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-foreground/60';
  cancel.textContent = labels.cancel;
  cancel.addEventListener('click', onCancel);
  const ok = document.createElement('button');
  ok.type = 'submit';
  ok.dataset.ok = '';
  ok.className = `h-9 rounded-md px-4 text-sm transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground/60 ${
    labels.destructive ? 'bg-destructive text-white' : 'bg-primary text-primary-foreground'
  }`;
  ok.textContent = labels.ok;
  ok.addEventListener('click', onOk);
  row.append(cancel, ok);
  return row;
}

/** Asks a yes/no question; true only when the OK button is pressed. */
export async function askConfirm(message: string, labels: Labels): Promise<boolean> {
  const answer = await open((dialog, done) => {
    dialog.setAttribute('role', 'alertdialog');
    const text = document.createElement('p');
    text.className = 'whitespace-pre-wrap leading-relaxed';
    text.textContent = message;
    dialog.append(
      text,
      buttons(
        labels,
        () => done('ok'),
        () => done(null),
      ),
    );
  });
  return answer === 'ok';
}

/** Asks for a line of text, starting from `value`; null when cancelled. */
export function askText(label: string, value: string, labels: Labels): Promise<string | null> {
  return open((dialog, done) => {
    const form = document.createElement('form');
    form.method = 'dialog';
    const caption = document.createElement('label');
    caption.className = 'block font-medium';
    caption.textContent = label;
    const input = document.createElement('input');
    input.type = 'text';
    input.value = value;
    input.className =
      'mt-2 h-9 w-full rounded-md border border-border bg-transparent px-3 text-sm outline-none focus:border-foreground/40';
    caption.append(input);
    form.append(
      caption,
      buttons(
        labels,
        () => {},
        () => done(null),
      ),
    );
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      done(input.value);
    });
    dialog.append(form);
    queueMicrotask(() => input.select());
  });
}
