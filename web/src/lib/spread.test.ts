import { describe, expect, it } from "vitest";
import { isCount, logTicks, scaler, useLog } from "./spread";

describe("log scale for counts", () => {
  it("uses a log scale for counts and a linear one for shares and medians", () => {
    expect(useLog({ kind: "pep", id: "pop" })).toBe(true);
    expect(useLog({ kind: "acs", id: "households" })).toBe(isCount({ kind: "acs", id: "households" }));
    expect(useLog({ kind: "acs", id: "median_income" })).toBe(false);
  });

  it("places values evenly by order of magnitude", () => {
    const at = scaler(100, 100000, true);
    expect(at(100)).toBeCloseTo(0);
    expect(at(1000)).toBeCloseTo(1 / 3);
    expect(at(10000)).toBeCloseTo(2 / 3);
    expect(at(100000)).toBeCloseTo(1);
    expect(at(0)).toBe(0); // zero sits at the low end instead of failing
  });

  it("stays linear when asked", () => {
    expect(scaler(0, 200, false)(50)).toBeCloseTo(0.25);
  });

  it("ticks on 1, 2 and 5 times powers of ten, widened to the outer ticks", () => {
    const t = logTicks(160, 216000);
    expect(t.lo).toBe(100);
    expect(t.hi).toBe(500000);
    expect(t.ticks[0]).toBe(100);
    expect(t.ticks.at(-1)).toBe(500000);
    expect(t.ticks).toContain(10000);
    expect(t.ticks.every((v) => /^[125]0*$/.test(String(v)))).toBe(true);
  });
});
