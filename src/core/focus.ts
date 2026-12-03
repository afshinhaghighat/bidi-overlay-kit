const TABBABLE = [
  'a[href]',
  'area[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'iframe',
  'audio[controls]',
  'video[controls]',
  '[contenteditable]:not([contenteditable="false"])',
  '[tabindex]',
].join(',');

function isVisible(el: HTMLElement): boolean {
  if (el.hidden) return false;
  // jsdom has no layout; treat elements as visible there.
  if (typeof el.getClientRects !== 'function' || el.getClientRects().length > 0) return true;
  return el.ownerDocument.defaultView?.navigator.userAgent.includes('jsdom') ?? false;
}

/** All tabbable elements within `root`, in DOM order (tabindex > 0 is treated as 0). */
export function getTabbables(root: ParentNode, exclude?: (el: HTMLElement) => boolean): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(TABBABLE)).filter(
    (el) => el.tabIndex >= 0 && !el.closest('[inert]') && isVisible(el) && !(exclude?.(el) ?? false),
  );
}

/**
 * Focus the tabbable element that comes after (or before) `reference` in the
 * document's tab order, skipping anything matched by `exclude`.
 * Returns `true` if focus moved.
 */
export function focusAdjacentTabbable(
  reference: HTMLElement,
  direction: 'next' | 'previous',
  exclude?: (el: HTMLElement) => boolean,
): boolean {
  const all = getTabbables(reference.ownerDocument, exclude);
  if (!all.includes(reference)) all.push(reference), all.sort(compareDocumentPosition);
  const index = all.indexOf(reference);
  const target = direction === 'next' ? all[index + 1] : all[index - 1];
  if (target) {
    target.focus();
    return true;
  }
  return false;
}

function compareDocumentPosition(a: Node, b: Node): number {
  if (a === b) return 0;
  return a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
}
