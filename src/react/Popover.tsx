import {
  createContext,
  forwardRef,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  type ButtonHTMLAttributes,
  type HTMLAttributes,
  type ReactNode,
} from 'react';
import { useBidiFloating, type UseBidiFloatingOptions, type UseBidiFloatingReturn } from './useBidiFloating';
import {
  OverlayPortal,
  composeHandlers,
  useDismissOnOutsidePointer,
  useMergedRefs,
  useOpenState,
  type PortalTarget,
} from './shared';
import { focusAdjacentTabbable, getTabbables } from '../core/focus';
import type { LogicalPlacement, Direction } from '../core/placement';

interface PopoverContextValue {
  open: boolean;
  setOpen: (open: boolean) => void;
  floating: UseBidiFloatingReturn;
  triggerRef: React.MutableRefObject<HTMLElement | null>;
  contentRef: React.MutableRefObject<HTMLElement | null>;
  contentId: string;
  portal: PortalTarget;
}

const PopoverContext = createContext<PopoverContextValue | null>(null);

function usePopoverContext(component: string) {
  const ctx = useContext(PopoverContext);
  if (!ctx) throw new Error(`[bidi-overlay-kit] <${component}> must be rendered inside <Popover>.`);
  return ctx;
}

export interface PopoverProps
  extends Omit<UseBidiFloatingOptions, 'open' | 'placement' | 'dir'> {
  children: ReactNode;
  /** Preferred logical placement. Default `'block-end-start'`. */
  placement?: LogicalPlacement;
  /** Force a direction; by default it is derived from the trigger. */
  dir?: Direction;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Where to render the content. `true` = document.body (default), `false` = in place. */
  portal?: PortalTarget;
}

/**
 * A non-modal popover (role="dialog") positioned with a logical placement.
 *
 * Interaction model:
 * - Click the trigger to toggle. Opening moves focus to the first tabbable
 *   element in the content (or the content itself).
 * - `Escape` closes and returns focus to the trigger.
 * - `Tab` past the last tabbable element closes the popover and moves focus
 *   to whatever follows the trigger in the page. `Shift+Tab` from the first
 *   element closes and returns focus to the trigger.
 * - Pointer-down outside trigger and content closes without moving focus.
 */
export function Popover({
  children,
  placement = 'block-end-start',
  dir,
  open: openProp,
  defaultOpen,
  onOpenChange,
  portal = true,
  ...floatingOptions
}: PopoverProps) {
  const [open, setOpen] = useOpenState(openProp, defaultOpen, onOpenChange);
  const floating = useBidiFloating({ ...floatingOptions, placement, dir, open });
  const triggerRef = useRef<HTMLElement | null>(null);
  const contentRef = useRef<HTMLElement | null>(null);
  const contentId = useId();

  useDismissOnOutsidePointer(
    open,
    (target) => !!(triggerRef.current?.contains(target) || contentRef.current?.contains(target)),
    () => setOpen(false),
  );

  const value = useMemo(
    () => ({ open, setOpen, floating, triggerRef, contentRef, contentId, portal }),
    [open, setOpen, floating, contentId, portal],
  );
  return <PopoverContext.Provider value={value}>{children}</PopoverContext.Provider>;
}

export type PopoverTriggerProps = ButtonHTMLAttributes<HTMLButtonElement>;

export const PopoverTrigger = forwardRef<HTMLButtonElement, PopoverTriggerProps>(function PopoverTrigger(
  { onClick, ...props },
  forwardedRef,
) {
  const ctx = usePopoverContext('PopoverTrigger');
  const ref = useMergedRefs<HTMLButtonElement>(forwardedRef, ctx.floating.setReference, (node) => {
    ctx.triggerRef.current = node;
  });
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      aria-expanded={ctx.open}
      aria-controls={ctx.open ? ctx.contentId : undefined}
      data-state={ctx.open ? 'open' : 'closed'}
      {...props}
      ref={ref}
      onClick={composeHandlers(onClick, () => ctx.setOpen(!ctx.open))}
    />
  );
});

export interface PopoverContentProps extends HTMLAttributes<HTMLDivElement> {
  /** Accessible label when the content has no visible heading. */
  'aria-label'?: string;
  /** Move focus into the content on open. Default `true`. */
  autoFocus?: boolean;
}

export const PopoverContent = forwardRef<HTMLDivElement, PopoverContentProps>(function PopoverContent(
  { style, onKeyDown, autoFocus = true, className, ...props },
  forwardedRef,
) {
  const ctx = usePopoverContext('PopoverContent');
  const { floating, open } = ctx;
  const ref = useMergedRefs<HTMLDivElement>(forwardedRef, floating.setFloating, (node) => {
    ctx.contentRef.current = node;
  });

  useEffect(() => {
    if (!open || !autoFocus) return;
    const el = ctx.contentRef.current;
    if (!el) return;
    const first = getTabbables(el)[0];
    (first ?? el).focus({ preventScroll: true });
  }, [open, autoFocus, ctx.contentRef]);

  const close = useCallback(
    (refocus: boolean) => {
      ctx.setOpen(false);
      if (refocus) ctx.triggerRef.current?.focus();
    },
    [ctx],
  );

  if (!open) return null;

  return (
    <OverlayPortal portal={ctx.portal}>
      <div
        role="dialog"
        id={ctx.contentId}
        tabIndex={-1}
        dir={floating.dir}
        data-placement={floating.placement}
        data-physical-placement={floating.physicalPlacement}
        data-state="open"
        className={className ?? 'bok-popover'}
        {...props}
        ref={ref}
        style={{
          ...floating.floatingStyles,
          transformOrigin: floating.transformOrigin,
          opacity: floating.isPositioned ? undefined : 0,
          ...style,
        }}
        onKeyDown={composeHandlers(onKeyDown, (event) => {
          if (event.key === 'Escape') {
            event.stopPropagation();
            close(true);
            return;
          }
          if (event.key !== 'Tab') return;
          const el = ctx.contentRef.current!;
          const tabbables = getTabbables(el);
          const first = tabbables[0];
          const last = tabbables[tabbables.length - 1];
          const active = el.ownerDocument.activeElement;
          if (event.shiftKey && (active === first || active === el)) {
            event.preventDefault();
            close(true);
          } else if (!event.shiftKey && (active === last || tabbables.length === 0)) {
            event.preventDefault();
            const trigger = ctx.triggerRef.current;
            ctx.setOpen(false);
            if (trigger && !focusAdjacentTabbable(trigger, 'next', (node) => el.contains(node))) trigger.focus();
          }
        })}
      />
    </OverlayPortal>
  );
});
