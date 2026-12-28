import type { Dice, GameData } from "@terminal-void/engine";
import { isObj, mapValues, type Obj } from "./data";

/** Tables whose rows carry their own id. In the files it is only the name of the row. */
const WITH_ID: ReadonlySet<string> = new Set(["classes", "races", "genders", "conditions", "spells", "skills", "items"]);

const DICE = /^(\d+)d(\d+)([+-]\d+)?$/;

/** "2d4+2" → the dice the engine rolls. Null if it isn't written like that. */
export function parseDice(text: string): Dice | null {
  const found = DICE.exec(text.replaceAll(" ", ""));
  return found && { count: Number(found[1]), sides: Number(found[2]), bonus: Number(found[3] ?? 0) };
}

/** Every text written like dice becomes dice, however deep. */
function withDice(value: unknown): unknown {
  if (typeof value === "string") return parseDice(value) ?? value;
  if (Array.isArray(value)) return value.map(withDice);
  return mapValues(value, withDice);
}

/** The old way, `expert` on a check, becomes that class's `checks.<id>: "expert"`, unless the class already says something for that check. */
function withExperts(game: Obj): Obj {
  const { checks, classes } = game;
  if (!isObj(checks) || !isObj(classes)) return game;
  const moved = Object.entries(checks).reduce<Obj>((all, [id, check]) => {
    const expert = isObj(check) ? check.expert : undefined;
    const cls = typeof expert === "string" ? all[expert] : undefined;
    if (!isObj(cls) || (isObj(cls.checks) && cls.checks[id] !== undefined)) return all;
    return { ...all, [expert as string]: { ...cls, checks: { ...(isObj(cls.checks) ? cls.checks : {}), [id]: "expert" } } };
  }, classes);
  return { ...game, classes: moved };
}

/** `files`: by name, what each file of `data/` holds. The things of `game.json` go on their own; each other file is a table. */
export function gameFrom({ game, names, ...tables }: Obj): GameData {
  // An empty stats table is a game without stats, as the checker sees it.
  const all = Object.entries(tables)
    .filter(([name, rows]) => name !== "stats" || !isObj(rows) || Object.keys(rows).length > 0)
    .map(([name, rows]) => [name, WITH_ID.has(name) ? mapValues(rows, (row, id) => (isObj(row) ? { id, ...row } : row)) : rows]);
  // The checker says what is wrong in it.
  // Names stay text, even one that looks like dice ("2d6").
  return { ...withExperts(withDice({ ...(isObj(game) && game), ...Object.fromEntries(all) }) as Obj), ...(names !== undefined && { names }) } as GameData;
}
