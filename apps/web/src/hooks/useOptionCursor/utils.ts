/** (index + delta) wrapped into 0..count-1; -1 when there is nothing to select. */
export function wrapIndex(index: number, delta: number, count: number): number {
  if (count <= 0) return -1;
  return (((index + delta) % count) + count) % count;
}
