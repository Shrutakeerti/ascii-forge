import test from "node:test";
import assert from "node:assert/strict";
import { processLuminance } from "../src/lib/processing";

test("Off preserves the original values", () => {
  const values = Float32Array.of(0, 80, 255);
  assert.equal(processLuminance(values, 3, 1, 3, "Off"), values);
});

test("Edges detects a boundary and leaves a flat image dark", () => {
  const flat = Float32Array.from({ length: 9 }, () => 120);
  assert.deepEqual([...processLuminance(flat, 3, 3, 4, "Edges")], Array(9).fill(0));
  const edge = processLuminance(Float32Array.of(0, 0, 255, 0, 0, 255, 0, 0, 255), 3, 3, 4, "Edges");
  assert.ok(edge[1]! > 0);
});

test("Floyd–Steinberg distributes error and does not mutate input", () => {
  const values = Float32Array.of(100, 100, 100, 100);
  assert.deepEqual([...processLuminance(values, 4, 1, 2, "Dithering")], [0, 255, 0, 0]);
  assert.deepEqual([...values], [100, 100, 100, 100]);
  assert.equal(processLuminance(values, 4, 1, 1, "Dithering"), values);
});
