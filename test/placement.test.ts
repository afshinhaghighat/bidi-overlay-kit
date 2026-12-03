import { describe, expect, it } from 'vitest';
import {
  LOGICAL_PLACEMENTS,
  isLogicalPlacement,
  oppositeLogicalSide,
  parseLogicalPlacement,
  toLogicalPlacement,
  toPhysicalPlacement,
  transformOrigin,
  type LogicalPlacement,
  type PhysicalPlacement,
} from '../src/core';

const table: Array<[LogicalPlacement, PhysicalPlacement, PhysicalPlacement]> = [
  // logical,             ltr,            rtl
  ['block-start', 'top', 'top'],
  ['block-start-start', 'top-start', 'top-end'],
  ['block-start-end', 'top-end', 'top-start'],
  ['block-end', 'bottom', 'bottom'],
  ['block-end-start', 'bottom-start', 'bottom-end'],
  ['block-end-end', 'bottom-end', 'bottom-start'],
  ['inline-start', 'left', 'right'],
  ['inline-start-start', 'left-start', 'right-start'],
  ['inline-start-end', 'left-end', 'right-end'],
  ['inline-end', 'right', 'left'],
  ['inline-end-start', 'right-start', 'left-start'],
  ['inline-end-end', 'right-end', 'left-end'],
];

describe('toPhysicalPlacement', () => {
  it.each(table)('%s → %s (ltr) / %s (rtl)', (logical, ltr, rtl) => {
    expect(toPhysicalPlacement(logical, 'ltr')).toBe(ltr);
    expect(toPhysicalPlacement(logical, 'rtl')).toBe(rtl);
  });

  it('covers every logical placement', () => {
    expect(table.map(([l]) => l).sort()).toEqual([...LOGICAL_PLACEMENTS].sort());
  });

  it('throws on unknown input', () => {
    expect(() => toPhysicalPlacement('bottom' as LogicalPlacement, 'ltr')).toThrow(/Unknown logical placement/);
  });
});

describe('toLogicalPlacement', () => {
  it.each(LOGICAL_PLACEMENTS.flatMap((p) => [[p, 'ltr'] as const, [p, 'rtl'] as const]))(
    'round-trips %s in %s',
    (placement, dir) => {
      expect(toLogicalPlacement(toPhysicalPlacement(placement, dir), dir)).toBe(placement);
    },
  );

  it('reports a flipped placement logically', () => {
    // A block-end-start menu that Floating UI flipped to the top, in RTL.
    expect(toLogicalPlacement('top-end', 'rtl')).toBe('block-start-start');
  });
});

describe('helpers', () => {
  it('parses side and alignment', () => {
    expect(parseLogicalPlacement('inline-end-start')).toEqual({ side: 'inline-end', alignment: 'start' });
    expect(parseLogicalPlacement('block-start')).toEqual({ side: 'block-start', alignment: null });
  });

  it('validates placements', () => {
    expect(isLogicalPlacement('block-end-end')).toBe(true);
    expect(isLogicalPlacement('bottom-end')).toBe(false);
    expect(isLogicalPlacement(42)).toBe(false);
  });

  it('finds the opposite side', () => {
    expect(oppositeLogicalSide('inline-start')).toBe('inline-end');
    expect(oppositeLogicalSide('block-end')).toBe('block-start');
  });

  it('computes a transform origin pointing at the trigger', () => {
    expect(transformOrigin('bottom-start')).toBe('left top');
    expect(transformOrigin('bottom-end')).toBe('right top');
    expect(transformOrigin('left-start')).toBe('right top');
    expect(transformOrigin('top')).toBe('center bottom');
  });
});
