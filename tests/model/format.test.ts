import { describe, expect, it } from "vitest";
import { formatDuration, formatHalfLifeText, formatValue } from "../../src/common/view/format.js";

describe("format", () => {
  it("never writes a mantissa of 10", () => {
    expect(formatValue(999_999_999.99, 3)).toBe("1 × 10⁹");
    expect(formatValue(4.468e9, 3)).toBe("4.5 × 10⁹");
    expect(formatValue(123.456, 3)).toBe("123");
  });

  it("picks the largest readable time unit", () => {
    expect(formatDuration(3600 * 6.01)).toBe("6.01 h");
    expect(formatDuration(2.943e-7)).toBe("294 ns");
    expect(formatDuration(1e9 * 365.25 * 86400)).toBe("1 × 10⁹ y");
  });
});

describe("formatHalfLifeText", () => {
  it("writes powers of ten and translates the unit", () => {
    expect(formatHalfLifeText("2.144E+6 y")).toBe("2.144 × 10⁶ y");
    expect(formatHalfLifeText("2.7E-21 s")).toBe("2.7 × 10⁻²¹ s");
    expect(formatHalfLifeText("> 1.3E+18 y", { y: "a", d: "j", h: "h" })).toBe("> 1.3 × 10¹⁸ a");
    expect(formatHalfLifeText("8.0252 d", { y: "a", d: "j", h: "h" })).toBe("8.0252 j");
    expect(formatHalfLifeText("Γ 5.57 eV")).toBe("Γ 5.57 eV");
    expect(formatHalfLifeText("")).toBe("");
  });
});
