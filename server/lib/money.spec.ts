import { fromMinor, isMinor, toMinor } from './money';

describe('money', () => {
  it.each([
    [0, 0],
    [12.5, 1250],
    [0.1 + 0.2, 30],
    [19.99, 1999],
    [1.005, 101],
    [-4.5, -450],
    [1_000_000, 100_000_000],
  ])('toMinor(%p) = %p', (major, minor) => {
    expect(toMinor(major)).toBe(minor);
  });

  it('round-trips', () => {
    for (const minor of [0, 1, 99, 1250, 123456789])
      expect(toMinor(fromMinor(minor))).toBe(minor);
  });

  it('rejects non-integers and non-finite amounts', () => {
    expect(() => fromMinor(12.5)).toThrow(RangeError);
    expect(() => toMinor(Number.NaN)).toThrow(RangeError);
    expect(() => toMinor(Infinity)).toThrow(RangeError);
  });

  it('isMinor accepts safe integers only', () => {
    expect(isMinor(100)).toBe(true);
    expect(isMinor(1.5)).toBe(false);
    expect(isMinor('100')).toBe(false);
  });
});
