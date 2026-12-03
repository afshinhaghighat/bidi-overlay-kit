/**
 * Logical ↔ physical placement mapping.
 *
 * A *logical* placement describes where an overlay sits relative to its
 * trigger in terms of writing direction, the same way CSS logical
 * properties do:
 *
 * - `block-start` / `block-end`   → before / after the trigger in the block
 *   axis (above / below for horizontal writing modes).
 * - `inline-start` / `inline-end` → before / after the trigger in the inline
 *   axis (left / right in LTR, right / left in RTL).
 *
 * The optional alignment suffix (`-start` / `-end`) aligns the overlay to the
 * start or end edge of the trigger along the cross axis. For block sides the
 * cross axis is the inline axis, so the alignment mirrors with direction.
 * For inline sides the cross axis is the block axis, so it never mirrors.
 *
 * A *physical* placement is what Floating UI understands
 * (`top`, `bottom-start`, `right-end`, …), interpreted with LTR semantics:
 * `-start` means left (for top/bottom) or top (for left/right).
 */

export type Direction = 'ltr' | 'rtl';

export type LogicalSide = 'block-start' | 'block-end' | 'inline-start' | 'inline-end';
export type Alignment = 'start' | 'end';
export type LogicalPlacement = LogicalSide | `${LogicalSide}-${Alignment}`;

export type PhysicalSide = 'top' | 'bottom' | 'left' | 'right';
export type PhysicalPlacement = PhysicalSide | `${PhysicalSide}-${Alignment}`;

export const LOGICAL_PLACEMENTS: readonly LogicalPlacement[] = [
  'block-start',
  'block-start-start',
  'block-start-end',
  'block-end',
  'block-end-start',
  'block-end-end',
  'inline-start',
  'inline-start-start',
  'inline-start-end',
  'inline-end',
  'inline-end-start',
  'inline-end-end',
] as const;

const LOGICAL_SIDES: readonly LogicalSide[] = ['block-start', 'block-end', 'inline-start', 'inline-end'];

export function isLogicalPlacement(value: unknown): value is LogicalPlacement {
  return typeof value === 'string' && (LOGICAL_PLACEMENTS as readonly string[]).includes(value);
}

/** Split a logical placement into its side and optional alignment. */
export function parseLogicalPlacement(placement: LogicalPlacement): {
  side: LogicalSide;
  alignment: Alignment | null;
} {
  for (const side of LOGICAL_SIDES) {
    if (placement === side) return { side, alignment: null };
    if (placement.startsWith(side + '-')) {
      return { side, alignment: placement.slice(side.length + 1) as Alignment };
    }
  }
  throw new TypeError(`[bidi-overlay-kit] Unknown logical placement "${placement}"`);
}

function flipAlignment(alignment: Alignment): Alignment {
  return alignment === 'start' ? 'end' : 'start';
}

/** Map a logical side to the physical side for a given direction. */
export function toPhysicalSide(side: LogicalSide, dir: Direction): PhysicalSide {
  switch (side) {
    case 'block-start':
      return 'top';
    case 'block-end':
      return 'bottom';
    case 'inline-start':
      return dir === 'rtl' ? 'right' : 'left';
    case 'inline-end':
      return dir === 'rtl' ? 'left' : 'right';
  }
}

/**
 * Resolve a logical placement into a physical (LTR-semantics) placement.
 *
 * @example
 * toPhysicalPlacement('block-end-start', 'ltr') // 'bottom-start' (left edges aligned)
 * toPhysicalPlacement('block-end-start', 'rtl') // 'bottom-end'   (right edges aligned)
 * toPhysicalPlacement('inline-end-start', 'rtl') // 'left-start'
 */
export function toPhysicalPlacement(placement: LogicalPlacement, dir: Direction): PhysicalPlacement {
  const { side, alignment } = parseLogicalPlacement(placement);
  const physicalSide = toPhysicalSide(side, dir);
  if (!alignment) return physicalSide;
  const isBlockSide = side === 'block-start' || side === 'block-end';
  const physicalAlignment = isBlockSide && dir === 'rtl' ? flipAlignment(alignment) : alignment;
  return `${physicalSide}-${physicalAlignment}`;
}

/**
 * Inverse of {@link toPhysicalPlacement}. Useful to report the *final*
 * placement (after Floating UI's flip middleware) back in logical terms.
 */
export function toLogicalPlacement(placement: PhysicalPlacement, dir: Direction): LogicalPlacement {
  const [physicalSide, physicalAlignment] = placement.split('-') as [PhysicalSide, Alignment | undefined];
  let side: LogicalSide;
  switch (physicalSide) {
    case 'top':
      side = 'block-start';
      break;
    case 'bottom':
      side = 'block-end';
      break;
    case 'left':
      side = dir === 'rtl' ? 'inline-end' : 'inline-start';
      break;
    case 'right':
      side = dir === 'rtl' ? 'inline-start' : 'inline-end';
      break;
    default:
      throw new TypeError(`[bidi-overlay-kit] Unknown physical placement "${placement}"`);
  }
  if (!physicalAlignment) return side;
  const isBlockSide = side === 'block-start' || side === 'block-end';
  const alignment = isBlockSide && dir === 'rtl' ? flipAlignment(physicalAlignment) : physicalAlignment;
  return `${side}-${alignment}`;
}

/** The logical side opposite to the given one. */
export function oppositeLogicalSide(side: LogicalSide): LogicalSide {
  switch (side) {
    case 'block-start':
      return 'block-end';
    case 'block-end':
      return 'block-start';
    case 'inline-start':
      return 'inline-end';
    case 'inline-end':
      return 'inline-start';
  }
}

/**
 * A CSS `transform-origin` that points back at the trigger, handy for
 * scale/fade-in animations that should grow out of the trigger.
 */
export function transformOrigin(placement: PhysicalPlacement): string {
  const [side, alignment] = placement.split('-') as [PhysicalSide, Alignment | undefined];
  const opposite: Record<PhysicalSide, string> = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' };
  const isVertical = side === 'top' || side === 'bottom';
  const cross = !alignment ? 'center' : isVertical ? (alignment === 'start' ? 'left' : 'right') : alignment === 'start' ? 'top' : 'bottom';
  return isVertical ? `${cross} ${opposite[side]}` : `${opposite[side]} ${cross}`;
}
