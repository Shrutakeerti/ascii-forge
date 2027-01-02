/** Calculate the adjusted luminance used to choose a character for a pixel. */
export function pixelLuminance(
  r: number, g: number, b: number, contrast: number, brightness: number,
  lightPalette: boolean, invert: boolean,
): number {
  const adjusted = (0.2126 * r + 0.7152 * g + 0.0722 * b - 128) * contrast + 128 + brightness;
  let luminance = Math.min(255, Math.max(0, adjusted));
  if (lightPalette) luminance = 255 - luminance;
  if (invert) luminance = 255 - luminance;
  return luminance;
}

/** Map a luminance in the range 0–255 onto a nonempty character ramp. */
export function characterAtLuminance(luminance: number, characters: string[]): string {
  return characters[Math.round((luminance / 255) * (characters.length - 1))]!;
}

/** Return the character list for a custom ramp, falling back to `" #"` when fewer than 2 characters are given. */
export function selectCustomRamp(customRamp: string): string[] {
  const chars = Array.from(customRamp);
  return chars.length > 1 ? chars : [" ", "#"];
}
