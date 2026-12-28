import { describe, expect, it } from "vitest";
import { BatemanSolution } from "../../src/common/model/bateman.js";
import { SECONDS_PER_YEAR } from "../../src/common/model/NuclearConstants.js";
import { chainEndPoints, datingClock, SERIES, slowestDaughter } from "../../src/decay-chains/model/DecayChainsModel.js";

describe("DecayChainsModel", () => {
  it("reads the age of an equilibrium U-238 sample from Pb-206/U-238", () => {
    const chain = SERIES[2];
    if (!chain) {
      throw new Error("no U-238 series");
    }
    const solution = new BatemanSolution(chain);
    const t = 1e9 * SECONDS_PER_YEAR;
    const clock = datingClock(chain, solution, t);
    expect(clock.ratio).toBeCloseTo(Math.expm1(chain.parent.lambda * t), 3);
    expect(clock.age / t).toBeCloseTo(1, 3);
  });

  it("dates every series within 10 % after one parent half-life", () => {
    for (const chain of SERIES) {
      const t = Math.LN2 / chain.parent.lambda;
      const { age } = datingClock(chain, new BatemanSolution(chain), t);
      expect(age / t, chain.parent.label).toBeGreaterThan(0.9);
      expect(age / t, chain.parent.label).toBeLessThan(1.001);
    }
  });

  it("counts Bi-209 as an end point of the Np-237 series only", () => {
    expect(SERIES.map((chain) => chainEndPoints(chain).map((node) => node.label))).toEqual([
      ["Pb-208"],
      expect.arrayContaining(["Bi-209", "Tl-205"]),
      expect.arrayContaining(["Pb-206"]),
      ["Pb-207"],
    ]);
  });

  it("follows the slowest daughter towards equilibrium", () => {
    const chain = SERIES[2];
    if (!chain) {
      throw new Error("no U-238 series");
    }
    const solution = new BatemanSolution(chain);
    const early = slowestDaughter(chain, solution, 1e3 * SECONDS_PER_YEAR);
    const late = slowestDaughter(chain, solution, 1e8 * SECONDS_PER_YEAR);
    expect(early?.node.label).toBe("U-234");
    expect(early?.relativeActivity).toBeLessThan(0.01);
    expect(late?.relativeActivity).toBeCloseTo(1, 3);
  });
});
