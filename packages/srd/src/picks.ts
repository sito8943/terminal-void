// What an import adds to a game: the entries picked, and what they need that the game doesn't have yet.
import type { Entry, Pack, SrdTable } from "./types";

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
}

export interface Import {
  /** What they need first, then what was picked; each once, and nothing the game has. */
  entries: readonly Picked[];
  /** The attack names to write in `content.attacks`. */
  attacks: Readonly<Record<string, string>>;
}

/** Its bonuses only to the checks the game has. */
function withChecks(entry: Entry, checks: readonly string[]): Entry {
  const own = entry.row.checks;
  if (typeof own !== "object" || own === null) return entry;
  const kept = Object.entries(own).filter(([check]) => checks.includes(check));
  const { checks: _all, ...row } = entry.row;
  const dropped = Object.keys(own).filter((check) => !checks.includes(check));
  return { ...entry, row: kept.length > 0 ? { ...row, checks: Object.fromEntries(kept) } : row, cut: [...entry.cut, ...dropped.map((check) => `Its ${check} bonus: the game has no ${check} check`)] };
}

/** The entries to add for the ones picked (`table` and `id`), in the order to add them. */
export function importOf(pack: Pack, have: Have, picked: readonly { table: SrdTable; id: string }[]): Import {
  const seen = new Set<string>();
  const entries: Picked[] = [];
  const isThere = (table: SrdTable, id: string) => have.ids[table]?.includes(id) === true;
  const add = (table: SrdTable, id: string, isNeeded: boolean) => {
    const key = `${table} ${id}`;
    if (seen.has(key) || isThere(table, id)) return;
    seen.add(key);
    const entry = pack[table].find((one) => one.id === id);
    if (!entry) return;
    for (const need of entry.needs) add(need.table, need.id, true);
    entries.push({ table, entry: withChecks(entry, have.checks), isNeeded });
  };
  for (const { table, id } of picked) add(table, id, false);
  const attacks = Object.fromEntries(entries.flatMap(({ entry }) => Object.entries(entry.attacks ?? {})).filter(([name]) => !have.attacks.includes(name)));
  return { entries, attacks };
}
