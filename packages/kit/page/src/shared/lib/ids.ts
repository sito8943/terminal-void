/** An id made from a name: `Café 2` → `cafe_2`, and one that is not taken. `word`: for a name without letters we can use. */
export function idFrom(name: string, taken: readonly string[], word: string): string {
  const plain = name.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
  const id = /^[a-z]/.test(plain) ? plain : `${word}${plain && `_${plain}`}`;
  if (!taken.includes(id)) return id;
  let n = 2;
  while (taken.includes(`${id}_${n}`)) n += 1;
  return `${id}_${n}`;
}
