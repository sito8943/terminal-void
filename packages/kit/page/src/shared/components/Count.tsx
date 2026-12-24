/** How many things need a look; nothing when there are none. */
export function Count({ of }: { of: number }) {
  return of > 0 ? <span className="count">{of}</span> : null;
}
