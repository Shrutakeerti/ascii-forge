import { describe, expect, it } from "vitest";
import { characterAtLuminance, pixelLuminance, selectCustomRamp } from "./convertMath";

describe("pixelLuminance", () => {
  it("preserves grayscale values and weights green more heavily than blue", () => {
    expect(pixelLuminance(100, 100, 100, 1, 0, false, false)).toBeCloseTo(100);
    expect(pixelLuminance(0, 255, 0, 1, 0, false, false))
      .toBeGreaterThan(pixelLuminance(0, 0, 255, 1, 0, false, false));
  });

  it("applies contrast around the midpoint and adds brightness", () => {
    expect(pixelLuminance(150, 150, 150, 2, 10, false, false)).toBeCloseTo(182);
    expect(pixelLuminance(100, 100, 100, 0, 12, false, false)).toBe(140);
  });

  it("clamps before applying palette and user inversion", () => {
    expect(pixelLuminance(255, 255, 255, 2, 20, false, false)).toBe(255);
    expect(pixelLuminance(0, 0, 0, 2, -20, true, false)).toBe(255);
    expect(pixelLuminance(255, 255, 255, 2, 20, false, true)).toBe(0);
    expect(pixelLuminance(255, 255, 255, 2, 20, true, true)).toBe(255);
  });
});

describe("characterAtLuminance", () => {
  it("maps endpoints and rounds to the nearest ramp entry", () => {
    const ramp = Array.from(" .█");
    expect(characterAtLuminance(0, ramp)).toBe(" ");
    expect(characterAtLuminance(64, ramp)).toBe(".");
    expect(characterAtLuminance(128, ramp)).toBe(".");
    expect(characterAtLuminance(255, ramp)).toBe("█");
  });

  it("supports single-character and Unicode ramps", () => {
    expect(characterAtLuminance(200, ["🌟"])).toBe("🌟");
    expect(characterAtLuminance(255, Array.from(" 🌟"))).toBe("🌟");
  });
});

describe("selectCustomRamp", () => {
  it("falls back to default ramp for empty and single-character inputs", () => {
    expect(selectCustomRamp("")).toEqual([" ", "#"]);
    expect(selectCustomRamp("x")).toEqual([" ", "#"]);
    expect(selectCustomRamp("🌟")).toEqual([" ", "#"]);
  });

  it("splits multi-character ramps by Unicode code point", () => {
    expect(selectCustomRamp(" .#")).toEqual([" ", ".", "#"]);
    expect(selectCustomRamp(" 🌟")).toEqual([" ", "🌟"]);
  });
});
