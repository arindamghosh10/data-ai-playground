/** Every number quoted in the Data basics lessons, recomputed from the lesson data. */
import { describe, expect, it } from "vitest";
import { mean, median, range, round, stdev, sum } from "../../src/lib/stats";
import { londonCups, tokyoCups, teamSalaries, founderSalary } from "../../src/data/basics";
import { orders } from "../../src/data/datasets";

describe("averages lesson", () => {
  it("London: total 350, mean 50, median 45", () => {
    expect(sum(londonCups)).toBe(350);
    expect(mean(londonCups)).toBe(50);
    expect(median(londonCups)).toBe(45);
  });
  it("salaries: mean 50 → 125, median 50 → 52.5", () => {
    expect(mean(teamSalaries)).toBe(50);
    expect(median(teamSalaries)).toBe(50);
    const all = [...teamSalaries, founderSalary];
    expect(mean(all)).toBe(125);
    expect(median(all)).toBe(52.5);
  });
  it("quiz medians and the weighted average", () => {
    expect(median([3, 9, 4])).toBe(4);
    expect(round(mean([3, 9, 4]), 1)).toBe(5.3);
    expect(median([2, 4, 6, 8])).toBe(5);
    expect(round((10 * 1000 + 20 * 10) / 1010, 2)).toBe(10.1);
  });
});

describe("spread lesson", () => {
  it("Tokyo also totals 350 (mean 50)", () => expect(sum(tokyoCups)).toBe(350));
  it("ranges 32 and 4", () => {
    expect(range(londonCups)).toBe(32);
    expect(range(tokyoCups)).toBe(4);
  });
  it("standard deviations: London 11.5 (n) / 12.4 (n−1), Tokyo 1.2", () => {
    expect(round(stdev(londonCups), 1)).toBe(11.5);
    expect(round(stdev(londonCups, true), 1)).toBe(12.4);
    expect(round(stdev(tokyoCups), 1)).toBe(1.2);
  });
  it("variance worked example: 930 / 7", () => {
    expect(sum(londonCups.map((x) => (x - 50) ** 2))).toBe(930);
    expect(round(930 / 7, 1)).toBe(132.9);
  });
});

describe("types lesson", () => {
  it("average order_id is 4.5", () => expect(mean(orders.map((o) => o.order_id))).toBe(4.5));
  it("dates as text sort wrongly", () => expect(["9/30/2026", "10/02/2026"].sort()).toEqual(["10/02/2026", "9/30/2026"]));
});

describe("probability lesson", () => {
  it("one die and complements", () => {
    expect(round((1 / 6) * 100, 1)).toBe(16.7);
    expect(round((5 / 6) * 100, 1)).toBe(83.3);
    expect(round((1 - (5 / 6) ** 4) * 100, 1)).toBe(51.8);
  });
  it("two dice: 36 pairs, 6 make 7, 1 makes 2", () => {
    const totals: number[] = [];
    for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) totals.push(a + b);
    expect(totals).toHaveLength(36);
    expect(totals.filter((t) => t === 7)).toHaveLength(6);
    expect(totals.filter((t) => t === 2)).toHaveLength(1);
    expect(round((1 / 36) * 100, 1)).toBe(2.8);
  });
  it("rain on at least one day: 75%", () => expect(1 - 0.5 * 0.5).toBe(0.75));
  it("rare disease test: about 9%", () => {
    const sick = 100, healthy = 99_900;
    const truePos = sick * 0.99, falsePos = healthy * 0.01;
    expect(round(truePos / (truePos + falsePos) * 100, 0)).toBe(9);
    expect(Math.round(truePos + falsePos)).toBe(1098);
  });
});
