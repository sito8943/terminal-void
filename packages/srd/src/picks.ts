// What an import adds to a game: the entries picked, and what they need that the game doesn't have yet.
import type { AttackText, Entry, Need, Pack, SrdTable } from "./types";

/** What the game has: by table, its ids; and the names of attacks its texts already have. */
export interface Have {
  ids: Readonly<Partial<Record<SrdTable, readonly string[]>>>;
  attacks: readonly string[];
  /** Its checks (`data/checks.json`): an enemy's bonus to one the game doesn't have is left out. */
  checks: readonly string[];
}

export interface Picked {
  table: SrdTable;
  entry: Entry;
  /** Not picked: something picked needs it. */
  isNeeded: boolean;
  /** Needed only by entries that can go without it: the maker may leave it out. */
  isOptional: boolean;
}

export interface Import {
  /** What they need first, then what was picked; each once, and nothing the game has. */
  entries: readonly Picked[];
  /** The attack names and hit lines to write in `content.attacks`. */
  attacks: Readonly<Record<string, AttackText>>;
  /** What the maker left out that would have come: entries named it, and now don't. */
  leftOut: readonly Picked[];
}

/** One need as a key: "conditions poisoned". */
export const needKey = ({ table, id }: { table: SrdTable; id: string }): string => `${table} ${id}`;

/** Its bonuses only to the checks the game has. */
function withChecks(entry: Entry, checks: readonly string[]): Entry {
  const own = entry.row.checks;
  if (typeof own !== "object" || own === null) return entry;
  const kept = Object.entries(own).filter(([check]) => checks.includes(check));
  const { checks: _all, ...row } = entry.row;
  const dropped = Object.keys(own).filter((check) => !checks.includes(check));
  return { ...entry, row: kept.length > 0 ? { ...row, checks: Object.fromEntries(kept) } : row, cut: [...entry.cut, ...dropped.map((check) => `Its ${check} bonus: the game has no ${check} check`)] };
}

type Row = Readonly<Record<string, unknown>>;

/** A spell or skill only for the classes the game has or gets now: with none, only enemies use it. */
function withClasses(entry: Entry, has: (cls: string) => boolean): Entry {
  const own = entry.row.classes;
  if (typeof own !== "object" || own === null) return entry;
  const gone = Object.keys(own).filter((cls) => !has(cls));
  if (gone.length === 0) return entry;
  const { classes: _all, ...rest } = entry.row;
  const kept = Object.entries(own).filter(([cls]) => has(cls));
  return { ...entry, row: kept.length > 0 ? { classes: Object.fromEntries(kept), ...rest } : rest, cut: [...entry.cut, `Classes the game doesn't have: ${gone.join(", ")}${kept.length === 0 ? " (only enemies use it)" : ""}`] };
}
const listIn = (row: Row, key: string): readonly unknown[] => (Array.isArray(row[key]) ? (row[key] as unknown[]) : []);
/** A list of the row without some ids; gone from the row when nothing is left. */
function withoutIds(row: Row, key: string, gone: readonly string[]): Row {
  const left = listIn(row, key).filter((one) => !gone.includes(String(one)));
  const { [key]: _, ...rest } = row;
  return left.length > 0 ? { ...rest, [key]: left } : rest;
}
/** An attack that no longer leaves a condition that is not coming. */
function withoutHit(attack: unknown, gone: readonly string[]): unknown {
  if (typeof attack !== "object" || attack === null) return attack;
  const { onHit, or, ...rest } = attack as Row;
  const condition = typeof onHit === "object" && onHit !== null ? (onHit as Row).condition : undefined;
  const keptHit = onHit === undefined || gone.includes(String(condition)) ? {} : { onHit };
  return { ...rest, ...keptHit, ...(Array.isArray(or) ? { or: or.map((one) => withoutHit(one, gone)) } : {}) };
}

/** The entry without what names things the maker left out: its attacks stop leaving those conditions, its lists lose them. */
function without(entry: Entry, gone: readonly Need[]): Entry {
  if (gone.length === 0) return entry;
  const ids = (table: SrdTable) => gone.filter((need) => need.table === table).map(({ id }) => id);
  const conditions = ids("conditions");
  const types = ids("damageTypes");
  let row: Row = entry.row;
  if (conditions.length > 0) row = withoutIds({ ...row, ...(row.attack === undefined ? {} : { attack: withoutHit(row.attack, conditions) }) }, "conditionImmunities", conditions);
  if (types.length > 0) row = ["weak", "resists", "immune", "absorbs", "stoppedBy"].reduce((now, key) => withoutIds(now, key, types), row);
  // A damage type whose group stays out is in none.
  if (types.includes(String(row.of)) && entry.needs.some((need) => need.table === "damageTypes" && need.id === row.of)) {
    const { of: _group, ...rest } = row;
    row = rest;
  }
  if (ids("skills").length > 0) row = withoutIds(row, "skills", ids("skills"));
  const spells = ids("spells");
  if (spells.length > 0) row = { ...row, effects: listIn(row, "effects").map((effect) => withoutIds(effect as Row, "stops", spells)) };
  return { ...entry, row, needs: entry.needs.filter((need) => !gone.some((one) => needKey(one) === needKey(need))), cut: [...entry.cut, ...gone.map(({ table, id }) => `Its ${id} (${table}): left out`)] };
}

/**
 * The entries to add for the ones picked (`table` and `id`), in the order to add them. `leftOut`: keys (needKey) of what the
 * maker unticked; only what nothing needs for sure can stay out.
 */
export function importOf(pack: Pack, have: Have, picked: readonly { table: SrdTable; id: string }[], leftOut: readonly string[] = []): Import {
  const isThere = (table: SrdTable, id: string) => have.ids[table]?.includes(id) === true;
  const find = (table: SrdTable, id: string) => pack[table].find((one) => one.id === id);
  // What comes for sure, from what was picked through what each one can't do without, and each optional one kept.
  const required = new Set<string>();
  const optional = new Set<string>();
  const reach = (table: SrdTable, id: string) => {
    const key = needKey({ table, id });
    if (required.has(key)) return;
    required.add(key);
    for (const need of find(table, id)?.needs ?? []) {
      if (need.optional) optional.add(needKey(need));
      else reach(need.table, need.id);
    }
  };
  for (const { table, id } of picked) reach(table, id);
  // Kept optional ones bring what they need; then nothing more changes.
  let more = true;
  while (more) {
    more = false;
    for (const key of optional) {
      if (required.has(key) || leftOut.includes(key)) continue;
      const [table, id] = key.split(" ") as [SrdTable, string];
      // Nothing to bring (a class the pack doesn't have yet): it stays out.
      if (!find(table, id)) continue;
      reach(table, id);
      more = true;
    }
  }
  const coming = (need: Need) => required.has(needKey(need)) || isThere(need.table, need.id);
  const seen = new Set<string>();
  const entries: Picked[] = [];
  const pickedKeys = new Set(picked.map(needKey));
  const add = (table: SrdTable, id: string) => {
    const key = needKey({ table, id });
    if (seen.has(key) || isThere(table, id) || !required.has(key)) return;
    seen.add(key);
    const entry = find(table, id);
    if (!entry) return;
    const gone = entry.needs.filter((need) => !coming(need));
    for (const need of entry.needs) if (coming(need)) add(need.table, need.id);
    const isNeeded = !pickedKeys.has(key);
    entries.push({ table, entry: withClasses(without(withChecks(entry, have.checks), gone), (cls) => isThere("classes", cls) || required.has(needKey({ table: "classes", id: cls }))), isNeeded, isOptional: isNeeded && optional.has(key) && !isRequiredBy(pack, required, key) });
  };
  for (const { table, id } of picked) add(table, id);
  const left = [...optional].filter((key) => !required.has(key)).flatMap((key) => {
    const [table, id] = key.split(" ") as [SrdTable, string];
    const entry = find(table, id);
    return entry && !isThere(table, id) ? [{ table, entry, isNeeded: true, isOptional: true }] : [];
  });
  const attacks = Object.fromEntries(entries.flatMap(({ entry }) => Object.entries(entry.attacks ?? {})).filter(([name]) => !have.attacks.includes(name)));
  return { entries, attacks, leftOut: left };
}

/** Something coming needs it for sure (not only as an optional need). */
function isRequiredBy(pack: Pack, required: ReadonlySet<string>, key: string): boolean {
  return [...required].some((one) => {
    const [table, id] = one.split(" ") as [SrdTable, string];
    return pack[table].find((entry) => entry.id === id)?.needs.some((need) => !need.optional && needKey(need) === key) === true;
  });
}
