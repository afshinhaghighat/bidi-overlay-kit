import {
  createContext,
  forwardRef,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type HTMLAttributes,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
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
import { inlineEndKey, inlineStartKey } from '../core/direction';
import { focusAdjacentTabbable } from '../core/focus';
import type { Direction, LogicalPlacement } from '../core/placement';

type FocusIntent = 'first' | 'last' | 'none';

interface MenuContextValue {
  id: string;
  rootId: string;
  triggerId: string;
  depth: number;
  open: boolean;
  setOpen: (open: boolean, focus?: FocusIntent) => void;
  closeAll: (refocusRoot: boolean) => void;
  floating: UseBidiFloatingReturn;
  triggerRef: React.MutableRefObject<HTMLElement | null>;
  listRef: React.MutableRefObject<HTMLElement | null>;
  parent: MenuContextValue | null;
  openSubmenuId: string | null;
  setOpenSubmenuId: (id: string | null) => void;
  pendingFocus: React.MutableRefObject<FocusIntent | null>;
  portal: PortalTarget;
  loop: boolean;
}

const MenuContext = createContext<MenuContextValue | null>(null);

function useMenuContext(component: string) {
  const ctx = useContext(MenuContext);
  if (!ctx) throw new Error(`[bidi-overlay-kit] <${component}> must be rendered inside <Menu>.`);
  return ctx;
}

const ITEM_SELECTOR = '[role="menuitem"],[role="menuitemcheckbox"],[role="menuitemradio"]';

function getItems(list: HTMLElement | null): HTMLElement[] {
  if (!list) return [];
  return Array.from(list.querySelectorAll<HTMLElement>(ITEM_SELECTOR)).filter(
    (el) => el.closest('[role="menu"]') === list && el.getAttribute('aria-disabled') !== 'true',
  );
}

function focusItem(el: HTMLElement | undefined) {
  el?.focus({ preventScroll: false });
}

export interface MenuProps extends Omit<UseBidiFloatingOptions, 'open' | 'placement' | 'dir'> {
  children: ReactNode;
  /**
   * Preferred logical placement. Default `'block-end-start'` for a root menu
   * and `'inline-end-start'` for a submenu.
   */
  placement?: LogicalPlacement;
  /** Force a direction; by default it is derived from the trigger's computed direction. */
  dir?: Direction;
  /** Controlled open state (root menus only). */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Where to render the list. `true` = document.body (default), `false` = in place. */
  portal?: PortalTarget;
  /** Wrap focus from the last item to the first and back. Default `true`. */
  loop?: boolean;
}

/**
 * A direction-aware menu button. Nest `<Menu>` inside a `<MenuList>` to build
 * submenus: the nested `<MenuTrigger>` becomes a `menuitem` that opens towards
 * the logical inline end — right in LTR, left in RTL.
 *
 * Keyboard model (WAI-ARIA menu button pattern, mirrored for RTL):
 * - Trigger: `Enter`/`Space`/`ArrowDown` open and focus the first item, `ArrowUp` the last.
 * - List: `ArrowDown`/`ArrowUp` move, `Home`/`End` jump, letters type-ahead.
 * - Inline-end arrow (→ in LTR, ← in RTL) opens a submenu; inline-start arrow closes it.
 * - `Escape` closes the current level and returns focus to its trigger.
 * - `Tab`/`Shift+Tab` close the whole menu tree and move focus to the element
 *   after/before the root trigger, as if the menu were not there.
 */
export function Menu({
  children,
  placement,
  dir,
  open: openProp,
  defaultOpen,
  onOpenChange,
  portal = true,
  loop = true,
  offset,
  ...floatingOptions
}: MenuProps) {
  const parent = useContext(MenuContext);
  const isSubmenu = parent !== null;
  const id = useId();
  const triggerId = useId();
  const [rootOpen, setRootOpen] = useOpenState(openProp, defaultOpen, onOpenChange);
  const [openSubmenuId, setOpenSubmenuId] = useState<string | null>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const listRef = useRef<HTMLElement | null>(null);
  const pendingFocus = useRef<FocusIntent | null>(null);

  const open = isSubmenu ? parent.open && parent.openSubmenuId === id : rootOpen;

  const floating = useBidiFloating({
    ...floatingOptions,
    offset: offset ?? (isSubmenu ? 2 : 4),
    placement: placement ?? (isSubmenu ? 'inline-end-start' : 'block-end-start'),
    dir,
    open,
  });

  const setOpen = useCallback(
    (next: boolean, focus: FocusIntent = 'first') => {
      pendingFocus.current = next ? focus : null;
      if (isSubmenu) parent.setOpenSubmenuId(next ? id : null);
      else setRootOpen(next);
    },
    [isSubmenu, parent, id, setRootOpen],
  );

  const closeAll = useCallback(
    (refocusRoot: boolean) => {
      if (parent) return parent.closeAll(refocusRoot);
      setRootOpen(false);
      if (refocusRoot) triggerRef.current?.focus();
    },
    [parent, setRootOpen],
  );

  // A closed menu forgets which submenu was open.
  useEffect(() => {
    if (!open) setOpenSubmenuId(null);
  }, [open]);

  const rootId = parent?.rootId ?? id;

  useDismissOnOutsidePointer(
    !isSubmenu && open,
    (target) => {
      const el = target instanceof Element ? target : target.parentElement;
      return el?.closest('[data-bok-menu-root]')?.getAttribute('data-bok-menu-root') === rootId;
    },
    () => setRootOpen(false),
  );

  const value = useMemo<MenuContextValue>(
    () => ({
      id,
      rootId,
      triggerId,
      depth: parent ? parent.depth + 1 : 0,
      open,
      setOpen,
      closeAll,
      floating,
      triggerRef,
      listRef,
      parent,
      openSubmenuId,
      setOpenSubmenuId,
      pendingFocus,
      portal,
      loop,
    }),
    [id, rootId, triggerId, parent, open, setOpen, closeAll, floating, openSubmenuId, portal, loop],
  );

  return <MenuContext.Provider value={value}>{children}</MenuContext.Provider>;
}

export type MenuTriggerProps = ButtonHTMLAttributes<HTMLButtonElement> & HTMLAttributes<HTMLDivElement>;

/**
 * Opens its `<Menu>`. At the root it renders a `<button>`; inside a
 * `<MenuList>` (i.e. a submenu) it renders a `menuitem` with `aria-haspopup`.
 */
export const MenuTrigger = forwardRef<HTMLElement, MenuTriggerProps>(function MenuTrigger(
  { onClick, onKeyDown, onPointerEnter, onPointerMove, children, className, ...props },
  forwardedRef,
) {
  const ctx = useMenuContext('MenuTrigger');
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const ref = useMergedRefs<HTMLElement>(forwardedRef, ctx.floating.setReference, (node) => {
    ctx.triggerRef.current = node;
  });
  useEffect(() => () => clearTimeout(hoverTimer.current), []);

  const common = {
    id: ctx.triggerId,
    'aria-haspopup': 'menu' as const,
    'aria-expanded': ctx.open,
    'aria-controls': ctx.open ? ctx.id : undefined,
    'data-state': ctx.open ? 'open' : 'closed',
  };

  if (!ctx.parent) {
    return (
      <button
        type="button"
        {...common}
        data-bok-menu-root={ctx.rootId}
        className={className}
        {...(props as ButtonHTMLAttributes<HTMLButtonElement>)}
        ref={ref as React.Ref<HTMLButtonElement>}
        onClick={composeHandlers(onClick as ((e: ReactMouseEvent<HTMLButtonElement>) => void) | undefined, () =>
          ctx.setOpen(!ctx.open, 'first'),
        )}
        onKeyDown={composeHandlers(
          onKeyDown as ((e: ReactKeyboardEvent<HTMLButtonElement>) => void) | undefined,
          (event) => {
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
              event.preventDefault();
              if (ctx.open) {
                const items = getItems(ctx.listRef.current);
                focusItem(event.key === 'ArrowDown' ? items[0] : items[items.length - 1]);
              } else {
                ctx.setOpen(true, event.key === 'ArrowDown' ? 'first' : 'last');
              }
            }
          },
        )}
      >
        {children}
      </button>
    );
  }

  // Submenu trigger: a menuitem inside the parent list.
  const dir = ctx.floating.dir;
  const parent = ctx.parent;
  return (
    <div
      role="menuitem"
      tabIndex={-1}
      {...common}
      className={className ?? 'bok-menu-item'}
      {...(props as HTMLAttributes<HTMLDivElement>)}
      ref={ref as React.Ref<HTMLDivElement>}
      onClick={composeHandlers(onClick as ((e: ReactMouseEvent<HTMLDivElement>) => void) | undefined, () => {
        if (ctx.open) {
          focusItem(getItems(ctx.listRef.current)[0]);
        } else {
          ctx.setOpen(true, 'first');
        }
      })}
      onKeyDown={composeHandlers(
        onKeyDown as ((e: ReactKeyboardEvent<HTMLDivElement>) => void) | undefined,
        (event) => {
          if (event.key === 'Enter' || event.key === ' ' || event.key === inlineEndKey(dir)) {
            event.preventDefault();
            event.stopPropagation();
            if (ctx.open) focusItem(getItems(ctx.listRef.current)[0]);
            else ctx.setOpen(true, 'first');
          }
        },
      )}
      onPointerEnter={composeHandlers(onPointerEnter, (event) => {
        if (event.pointerType === 'touch') return;
        clearTimeout(hoverTimer.current);
        hoverTimer.current = setTimeout(() => {
          if (parent.openSubmenuId !== ctx.id) ctx.setOpen(true, 'none');
        }, 120);
      })}
      onPointerMove={composeHandlers(onPointerMove, (event) => {
        if (event.pointerType === 'touch') return;
        const el = event.currentTarget;
        if (el.ownerDocument.activeElement !== el) el.focus({ preventScroll: true });
      })}
      onPointerLeave={() => clearTimeout(hoverTimer.current)}
    >
      {children}
    </div>
  );
});

export interface MenuListProps extends HTMLAttributes<HTMLDivElement> {
  /** Accessible label; defaults to being labelled by the trigger. */
  'aria-label'?: string;
}

/** The floating list of items. Renders nothing while its menu is closed. */
export const MenuList = forwardRef<HTMLDivElement, MenuListProps>(function MenuList(
  { style, onKeyDown, className, children, ...props },
  forwardedRef,
) {
  const ctx = useMenuContext('MenuList');
  const { floating, open } = ctx;
  const typeahead = useRef({ text: '', timer: undefined as ReturnType<typeof setTimeout> | undefined });
  const ref = useMergedRefs<HTMLDivElement>(forwardedRef, floating.setFloating, (node) => {
    ctx.listRef.current = node;
  });

  // Move focus into the list once it is mounted (and positioned enough to be focusable).
  useEffect(() => {
    if (!open) return;
    const intent = ctx.pendingFocus.current;
    ctx.pendingFocus.current = null;
    if (!intent || intent === 'none') return;
    const items = getItems(ctx.listRef.current);
    const target = intent === 'last' ? items[items.length - 1] : items[0];
    (target ?? ctx.listRef.current)?.focus({ preventScroll: true });
  }, [open, ctx.pendingFocus, ctx.listRef]);

  useEffect(() => () => clearTimeout(typeahead.current.timer), []);

  if (!open) return null;

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const list = ctx.listRef.current;
    if (!list) return;
    // Events from nested (portaled) submenus bubble through the React tree; ignore them.
    const owner = (event.target as Element).closest?.('[role="menu"]');
    if (owner !== list) return;

    const items = getItems(list);
    const active = list.ownerDocument.activeElement as HTMLElement | null;
    const index = active ? items.indexOf(active) : -1;
    const dir = floating.dir;

    const move = (next: number) => {
      event.preventDefault();
      if (items.length === 0) return;
      let target = next;
      if (ctx.loop) target = (next + items.length) % items.length;
      else target = Math.min(Math.max(next, 0), items.length - 1);
      focusItem(items[target]);
    };

    switch (event.key) {
      case 'ArrowDown':
        return move(index < 0 ? 0 : index + 1);
      case 'ArrowUp':
        return move(index < 0 ? items.length - 1 : index - 1);
      case 'Home':
      case 'PageUp':
        return move(0);
      case 'End':
      case 'PageDown':
        return move(items.length - 1);
      case 'Escape': {
        event.preventDefault();
        event.stopPropagation();
        if (ctx.parent) {
          ctx.setOpen(false);
          ctx.triggerRef.current?.focus();
        } else {
          ctx.closeAll(true);
        }
        return;
      }
      case 'Tab': {
        event.preventDefault();
        let root: MenuContextValue = ctx;
        while (root.parent) root = root.parent;
        const trigger = root.triggerRef.current;
        root.setOpen(false);
        if (trigger) {
          const moved = focusAdjacentTabbable(trigger, event.shiftKey ? 'previous' : 'next', (el) =>
            !!el.closest(`[role="menu"][data-bok-menu-root]`),
          );
          if (!moved) trigger.focus();
        }
        return;
      }
      default:
        break;
    }

    if (event.key === inlineStartKey(dir) && ctx.parent) {
      event.preventDefault();
      event.stopPropagation();
      ctx.setOpen(false);
      ctx.triggerRef.current?.focus();
      return;
    }

    // Type-ahead: focus the next item whose text starts with the typed characters.
    if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey && event.key !== ' ') {
      const state = typeahead.current;
      clearTimeout(state.timer);
      state.text += event.key.toLocaleLowerCase();
      state.timer = setTimeout(() => (state.text = ''), 500);
      const ordered = [...items.slice(index + 1), ...items.slice(0, index + 1)];
      const label = (el: HTMLElement) =>
        (el.getAttribute('data-text-value') ?? el.textContent ?? '').trim().toLocaleLowerCase();
      const match =
        ordered.find((el) => label(el).startsWith(state.text)) ??
        (state.text.length > 1 ? undefined : ordered.find((el) => label(el).startsWith(event.key.toLocaleLowerCase())));
      if (match) {
        event.preventDefault();
        focusItem(match);
      }
    }
  };

  return (
    <OverlayPortal portal={ctx.portal}>
      <div
        role="menu"
        id={ctx.id}
        tabIndex={-1}
        aria-orientation="vertical"
        aria-labelledby={props['aria-label'] ? undefined : ctx.triggerId}
        dir={floating.dir}
        data-bok-menu-root={ctx.rootId}
        data-depth={ctx.depth}
        data-placement={floating.placement}
        data-physical-placement={floating.physicalPlacement}
        data-state="open"
        className={className ?? 'bok-menu'}
        {...props}
        ref={ref}
        style={{
          ...floating.floatingStyles,
          transformOrigin: floating.transformOrigin,
          opacity: floating.isPositioned ? undefined : 0,
          ...style,
        }}
        onKeyDown={composeHandlers(onKeyDown, handleKeyDown)}
      >
        {children}
      </div>
    </OverlayPortal>
  );
});

export interface MenuItemProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onSelect'> {
  /**
   * Called when the item is activated by click, `Enter` or `Space`.
   * Call `event.preventDefault()` to keep the menu open.
   */
  onSelect?: (event: ReactMouseEvent<HTMLDivElement> | ReactKeyboardEvent<HTMLDivElement>) => void;
  disabled?: boolean;
  /** Text used for type-ahead when the item's content is not plain text. */
  textValue?: string;
}

export const MenuItem = forwardRef<HTMLDivElement, MenuItemProps>(function MenuItem(
  { onSelect, disabled, textValue, onClick, onKeyDown, onPointerMove, className, ...props },
  forwardedRef,
) {
  const ctx = useMenuContext('MenuItem');
  const select = (event: ReactMouseEvent<HTMLDivElement> | ReactKeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    onSelect?.(event);
    if (!event.defaultPrevented) ctx.closeAll(true);
  };
  return (
    <div
      role="menuitem"
      tabIndex={-1}
      aria-disabled={disabled || undefined}
      data-disabled={disabled ? '' : undefined}
      data-text-value={textValue}
      className={className ?? 'bok-menu-item'}
      {...props}
      ref={forwardedRef}
      onClick={composeHandlers(onClick, select)}
      onKeyDown={composeHandlers(onKeyDown, (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          // Select before preventDefault so `onSelect` can opt out with its own preventDefault.
          select(event);
          // Stop Enter/Space from "clicking" the trigger that just received focus back.
          event.preventDefault();
        }
      })}
      onPointerMove={composeHandlers(onPointerMove, (event) => {
        if (event.pointerType === 'touch' || disabled) return;
        const el = event.currentTarget;
        if (el.ownerDocument.activeElement !== el) el.focus({ preventScroll: true });
        if (ctx.openSubmenuId) ctx.setOpenSubmenuId(null);
      })}
    />
  );
});

/** A visual and semantic divider between groups of items. */
export const MenuSeparator = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(function MenuSeparator(
  { className, ...props },
  ref,
) {
  return <div role="separator" className={className ?? 'bok-menu-separator'} {...props} ref={ref} />;
});

/** Groups related items under an accessible label. */
export const MenuGroup = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement> & { label?: ReactNode }>(
  function MenuGroup({ label, children, className, ...props }, ref) {
    const labelId = useId();
    return (
      <div
        role="group"
        aria-labelledby={label ? labelId : undefined}
        className={className ?? 'bok-menu-group'}
        {...props}
        ref={ref}
      >
        {label ? (
          <div id={labelId} className="bok-menu-label" role="presentation">
            {label}
          </div>
        ) : null}
        {children}
      </div>
    );
  },
);
