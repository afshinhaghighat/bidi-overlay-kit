import { useCallback, useEffect, useRef, useState, type ReactNode, type Ref, type RefCallback } from 'react';
import { createPortal } from 'react-dom';

export type PortalTarget = boolean | HTMLElement | null | (() => HTMLElement | null);

/**
 * Render children into `document.body` (default), a given element, or in place
 * (`portal={false}`). A portal escapes `overflow: hidden` and stacking
 * contexts, but also leaves the trigger's DOM subtree — which is why every
 * overlay copies the trigger's direction onto itself as a `dir` attribute.
 */
export function OverlayPortal({ portal = true, children }: { portal?: PortalTarget; children: ReactNode }) {
  if (portal === false) return <>{children}</>;
  // Overlays only open after user interaction, so there is nothing to hydrate on the server.
  if (typeof document === 'undefined') return null;
  const target = portal === true ? document.body : typeof portal === 'function' ? portal() : portal;
  return createPortal(children, target ?? document.body);
}

/** Merge several refs into one callback ref. */
export function useMergedRefs<T>(...refs: Array<Ref<T> | undefined>): RefCallback<T> {
  const refsRef = useRef(refs);
  refsRef.current = refs;
  return useCallback((value: T | null) => {
    for (const ref of refsRef.current) {
      if (!ref) continue;
      if (typeof ref === 'function') ref(value);
      else (ref as { current: T | null }).current = value;
    }
  }, []);
}

/** Controlled/uncontrolled open state. */
export function useOpenState(
  open: boolean | undefined,
  defaultOpen: boolean | undefined,
  onOpenChange: ((open: boolean) => void) | undefined,
): [boolean, (next: boolean) => void] {
  const [internal, setInternal] = useState(defaultOpen ?? false);
  const isControlled = open !== undefined;
  const value = isControlled ? open : internal;
  const onChangeRef = useRef(onOpenChange);
  onChangeRef.current = onOpenChange;
  const setValue = useCallback(
    (next: boolean) => {
      if (!isControlled) setInternal(next);
      onChangeRef.current?.(next);
    },
    [isControlled],
  );
  return [value, setValue];
}

/** Call `handler` on pointerdown outside every element returned by `getElements`. */
export function useDismissOnOutsidePointer(
  active: boolean,
  isInside: (target: Node) => boolean,
  handler: () => void,
) {
  const isInsideRef = useRef(isInside);
  const handlerRef = useRef(handler);
  isInsideRef.current = isInside;
  handlerRef.current = handler;
  useEffect(() => {
    if (!active) return;
    const onPointerDown = (event: PointerEvent | MouseEvent) => {
      const target = event.target as Node | null;
      if (target && !isInsideRef.current(target)) handlerRef.current();
    };
    document.addEventListener('pointerdown', onPointerDown, true);
    return () => document.removeEventListener('pointerdown', onPointerDown, true);
  }, [active]);
}

export function composeHandlers<E extends { defaultPrevented: boolean }>(
  theirs: ((event: E) => void) | undefined,
  ours: (event: E) => void,
) {
  return (event: E) => {
    theirs?.(event);
    if (!event.defaultPrevented) ours(event);
  };
}
