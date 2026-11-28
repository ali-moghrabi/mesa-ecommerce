import { describe, expect, it } from "vitest";
import { formatMoney, formatSecondary, fromMinor, percentOff, toMinor } from "./money";

describe("money", () => {
  it.each([
    [0, 0],
    [12.5, 1250],
    [0.1 + 0.2, 30],
    [19.99, 1999],
    [1.005, 101],
    [-4.5, -450],
  ])("toMinor(%s) = %s", (major, minor) => expect(toMinor(major)).toBe(minor));

  it("fromMinor rejects non-integers", () => {
    expect(fromMinor(1250)).toBe(12.5);
    expect(() => fromMinor(12.5)).toThrow(RangeError);
  });

  it("formats whole amounts without decimals and others with two", () => {
    expect(formatMoney(4500, { currency: "USD" })).toBe("$45");
    expect(formatMoney(12950, { currency: "USD" })).toBe("$129.50");
    expect(formatMoney(4500, { currency: "USD", trimZeros: false })).toBe("$45.00");
  });

  it("formats the secondary currency rounded to roundTo", () => {
    // $45 × 89,500 = 4,027,500 → nearest 1,000
    expect(formatSecondary(4500, { code: "LBP", rate: 89500, roundTo: 1000 })).toBe("4,028,000 LBP");
  });

  it("percentOff is 0 unless compare-at is higher", () => {
    expect(percentOff(6800, 8500)).toBe(20);
    expect(percentOff(8500, 8500)).toBe(0);
    expect(percentOff(8500, null)).toBe(0);
    expect(percentOff(9000, 8500)).toBe(0);
  });
});
