import { describe, expect, it } from "vitest";
import { mean, median, mode, range, stdev, round } from "../../src/lib/stats";

describe("stats helpers", () => {
  it("mean and median", () => {
    expect(mean([1, 2, 3, 4])).toBe(2.5);
    expect(median([3, 1, 2])).toBe(2);
    expect(median([4, 1, 3, 2])).toBe(2.5);
  });
  it("mode returns every most-common value, or none", () => {
    expect(mode([1, 2, 2, 3, 3])).toEqual([2, 3]);
    expect(mode([1, 2, 3])).toEqual([]);
  });
  it("range and standard deviation", () => {
    expect(range([5, 1, 9])).toBe(8);
    expect(round(stdev([2, 4, 4, 4, 5, 5, 7, 9]), 3)).toBe(2);
    expect(round(stdev([2, 4, 4, 4, 5, 5, 7, 9], true), 3)).toBe(2.138);
  });
});
