import { useCallback, useLayoutEffect, useMemo, useState, useEffect } from 'react';
import {
  autoUpdate,
  flip,
  offset as offsetMiddleware,
  shift,
  size as sizeMiddleware,
  useFloating,
  type Middleware,
  type ReferenceType,
  type Strategy,
} from '@floating-ui/react-dom';
import { platform as domPlatform, type Platform } from '@floating-ui/dom';
import {
  toLogicalPlacement,
  toPhysicalPlacement,
  transformOrigin,
  type Direction,
  type LogicalPlacement,
  type PhysicalPlacement,
} from '../core/placement';
import { getDirection, observeDirection } from '../core/direction';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

/**
 * Floating UI mirrors `-start`/`-end` alignment by itself when the *floating*
 * element is RTL. We already resolve the physical placement from the
 * *trigger's* direction, so we turn that heuristic off to avoid mirroring twice.
 */
const ltrPlatform: Platform = { ...domPlatform, isRTL: () => false };

export interface UseBidiFloatingOptions {
  /** Preferred logical placement. Default `'block-end-start'`. */
  placement?: LogicalPlacement;
  /** Whether the overlay is open. Positioning only runs while open. */
  open?: boolean;
  /**
   * Force a direction instead of reading it from the trigger.
   * Leave undefined to derive it from the trigger's computed `direction`.
   */
  dir?: Direction;
  /** Gap between trigger and overlay in px. Default `4`. */
  offset?: number;
  /** Shift along the cross axis to stay in view. Default `true`. */
  shift?: boolean;
  /** Flip to the opposite side when there is not enough room. Default `true`. */
  flip?: boolean;
  /** Minimum distance to keep from the viewport/clipping edges, in px. Default `8`. */
  padding?: number;
  /**
   * Constrain the overlay's max-height/max-width to the available space and
   * expose it as `--bok-available-height` / `--bok-available-width`. Default `true`.
   */
  fitViewport?: boolean;
  /** CSS position strategy. Default `'absolute'`. */
  strategy?: Strategy;
  /** Extra Floating UI middleware, appended after the built-ins. */
  middleware?: Middleware[];
}

export interface UseBidiFloatingReturn {
  /** Attach to the trigger (reference) element. */
  setReference: (node: ReferenceType | null) => void;
  /** Attach to the overlay (floating) element. */
  setFloating: (node: HTMLElement | null) => void;
  reference: ReferenceType | null;
  floating: HTMLElement | null;
  /** Inline styles to spread on the overlay. */
  floatingStyles: React.CSSProperties;
  /** Direction derived from the trigger (or forced via options). Put it on the overlay as `dir`. */
  dir: Direction;
  /** Final logical placement after flip, e.g. `'block-start-start'`. */
  placement: LogicalPlacement;
  /** Final physical placement after flip, e.g. `'top-end'`. */
  physicalPlacement: PhysicalPlacement;
  /** CSS transform-origin pointing at the trigger. */
  transformOrigin: string;
  /** `true` once coordinates have been computed for the current open cycle. */
  isPositioned: boolean;
  /** Recompute position now. Scroll, resize and layout shifts already trigger this. */
  update: () => void;
}

/**
 * Low-level hook: position any overlay relative to a trigger using a
 * *logical* placement. The physical placement is resolved at render time
 * from the trigger's computed direction, so the same component mirrors
 * correctly in LTR, RTL and mixed-direction pages.
 */
export function useBidiFloating(options: UseBidiFloatingOptions = {}): UseBidiFloatingReturn {
  const {
    placement = 'block-end-start',
    open = true,
    dir: forcedDir,
    offset = 4,
    shift: enableShift = true,
    flip: enableFlip = true,
    padding = 8,
    fitViewport = true,
    strategy = 'absolute',
    middleware: extraMiddleware,
  } = options;

  const [referenceEl, setReferenceEl] = useState<ReferenceType | null>(null);
  const [detectedDir, setDetectedDir] = useState<Direction>('ltr');

  // Derive direction from the trigger, and keep it in sync with dir changes.
  useIsomorphicLayoutEffect(() => {
    if (forcedDir || !referenceEl || !(referenceEl instanceof Element)) return;
    setDetectedDir(getDirection(referenceEl));
    return observeDirection(referenceEl, setDetectedDir);
  }, [referenceEl, forcedDir]);

  // Re-read when opening, in case direction changed through a stylesheet.
  useIsomorphicLayoutEffect(() => {
    if (open && !forcedDir && referenceEl instanceof Element) setDetectedDir(getDirection(referenceEl));
  }, [open]);

  const dir = forcedDir ?? detectedDir;
  const requested = toPhysicalPlacement(placement, dir);

  const middleware = useMemo(() => {
    const list: Middleware[] = [offsetMiddleware(offset)];
    if (enableFlip) list.push(flip({ padding, crossAxis: false, fallbackAxisSideDirection: 'end' }));
    if (enableShift) list.push(shift({ padding }));
    if (fitViewport) {
      list.push(
        sizeMiddleware({
          padding,
          apply({ availableHeight, availableWidth, elements }) {
            const style = elements.floating.style;
            style.setProperty('--bok-available-height', `${Math.max(0, availableHeight)}px`);
            style.setProperty('--bok-available-width', `${Math.max(0, availableWidth)}px`);
            style.maxHeight = `${Math.max(0, availableHeight)}px`;
          },
        }),
      );
    }
    if (extraMiddleware) list.push(...extraMiddleware);
    return list;
  }, [offset, enableFlip, enableShift, fitViewport, padding, extraMiddleware]);

  const floating = useFloating({
    open,
    placement: requested,
    strategy,
    middleware,
    platform: ltrPlatform,
    // Position with top/left instead of a transform. A CSS `scale` or `translate` entry
    // animation would otherwise multiply into the positioning transform and slide the
    // overlay from the wrong side.
    transform: false,
    whileElementsMounted: autoUpdate,
  });

  const setReference = useCallback(
    (node: ReferenceType | null) => {
      floating.refs.setReference(node);
      setReferenceEl(node);
    },
    [floating.refs],
  );

  const finalPhysical = (floating.placement ?? requested) as PhysicalPlacement;

  return {
    setReference,
    setFloating: floating.refs.setFloating,
    reference: referenceEl,
    floating: floating.elements.floating,
    floatingStyles: floating.floatingStyles,
    dir,
    placement: toLogicalPlacement(finalPhysical, dir),
    physicalPlacement: finalPhysical,
    transformOrigin: transformOrigin(finalPhysical),
    isPositioned: floating.isPositioned,
    update: floating.update,
  };
}
