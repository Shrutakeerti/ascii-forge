export type ProcessingMode = "Off" | "Edges" | "Dithering";

/** Process adjusted brightness values without changing the source colour samples. */
export function processLuminance(
  values: Float32Array, width: number, height: number, levels: number, mode: ProcessingMode,
): Float32Array {
  if (mode === "Off") return values;
  const output = new Float32Array(values.length);
  if (mode === "Edges") {
    for (let y = 0; y < height; y++) {
      const top = Math.max(0, y - 1) * width;
      const mid = y * width;
      const bottom = Math.min(height - 1, y + 1) * width;
      for (let x = 0; x < width; x++) {
        const left = Math.max(0, x - 1), right = Math.min(width - 1, x + 1);
        const tl = values[top + left]!, tr = values[top + right]!;
        const bl = values[bottom + left]!, br = values[bottom + right]!;
        const gx = -tl + tr - 2 * values[mid + left]! + 2 * values[mid + right]! - bl + br;
        const gy = -tl - 2 * values[top + x]! - tr + bl + 2 * values[bottom + x]! + br;
        output[mid + x] = Math.min(255, Math.sqrt(gx * gx + gy * gy) / 4);
      }
    }
    return output;
  }
  if (levels < 2) return values;
  const work = new Float32Array(values);
  const step = 255 / (levels - 1);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      const old = Math.max(0, Math.min(255, work[i]!));
      const quantized = Math.round(old / step) * step;
      output[i] = quantized;
      const error = old - quantized;
      if (x + 1 < width) work[i + 1]! += error * 7 / 16;
      if (y + 1 < height) {
        if (x > 0) work[i + width - 1]! += error * 3 / 16;
        work[i + width]! += error * 5 / 16;
        if (x + 1 < width) work[i + width + 1]! += error / 16;
      }
    }
  }
  return output;
}
