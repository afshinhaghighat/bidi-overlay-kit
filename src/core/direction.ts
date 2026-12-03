import type { Direction } from './placement';

/**
 * Read the *computed* text direction of an element.
 *
 * This honours `dir` attributes on any ancestor, `dir="auto"` resolution,
 * and the CSS `direction` property — exactly what the browser uses to lay
 * out the trigger's own text. Falls back to `'ltr'` outside the browser.
 */
export function getDirection(element: Element | null | undefined): Direction {
  if (!element || typeof window === 'undefined') return 'ltr';
  const view = element.ownerDocument?.defaultView ?? window;
  const computed = view.getComputedStyle(element).direction;
  if (computed === 'rtl' || computed === 'ltr') return computed;
  // Some environments (older jsdom) do not compute `direction`; walk up the tree.
  const host = element.closest('[dir]');
  const attr = host?.getAttribute('dir')?.toLowerCase();
  return attr === 'rtl' ? 'rtl' : 'ltr';
}

/** Arrow key that moves *towards the inline end* (into a submenu) for a direction. */
export function inlineEndKey(dir: Direction): 'ArrowRight' | 'ArrowLeft' {
  return dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
}

/** Arrow key that moves *towards the inline start* (out of a submenu) for a direction. */
export function inlineStartKey(dir: Direction): 'ArrowRight' | 'ArrowLeft' {
  return dir === 'rtl' ? 'ArrowRight' : 'ArrowLeft';
}

/**
 * Watch an element for anything that could change its computed direction:
 * a `dir` attribute or inline `style` change on the element or any ancestor.
 * Returns an unsubscribe function.
 */
export function observeDirection(element: Element, onChange: (dir: Direction) => void): () => void {
  if (typeof MutationObserver === 'undefined') return () => {};
  let current = getDirection(element);
  const root = element.ownerDocument.documentElement;
  const observer = new MutationObserver(() => {
    const next = getDirection(element);
    if (next !== current) {
      current = next;
      onChange(next);
    }
  });
  observer.observe(root, { attributes: true, attributeFilter: ['dir', 'style', 'class'], subtree: true });
  return () => observer.disconnect();
}
