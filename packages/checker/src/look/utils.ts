/** How bright a "#rgb" or "#rrggbb" color is, 0 to 1 (WCAG). */
function luminance(hex: string): number {
  const digits = hex.slice(1);
  const size = digits.length < 6 ? 1 : 2;
  const [r = 0, g = 0, b = 0] = [0, 1, 2].map((i) => {
    const part = digits.slice(i * size, (i + 1) * size);
    const value = parseInt(part.repeat(3 - size), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const [low = 0, high = 0] = [luminance(a), luminance(b)].toSorted((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
}
