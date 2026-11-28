/**
 * Puts text on the clipboard, or says it could not. A frame without the
 * `clipboard-write` permission (VS Code's webviews, editor panels that frame the
 * viewer) refuses `navigator.clipboard`; the older selection copy still works
 * there in most hosts, so it is the fallback before giving up.
 */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {}
  const area = document.createElement('textarea');
  area.value = text;
  area.setAttribute('readonly', '');
  area.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;';
  const focused = document.activeElement as HTMLElement | null;
  document.body.append(area);
  area.select();
  let copied = false;
  try {
    copied = document.execCommand('copy');
  } catch {}
  area.remove();
  focused?.focus?.();
  return copied;
}
