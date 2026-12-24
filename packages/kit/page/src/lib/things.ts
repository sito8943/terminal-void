import { changesSomething, dataEdit, GAME, idsOf, listOf, tableOf, textsOf, valueAt } from "./data";
import { textsFile, withoutWords } from "./texts";
import type { ClassData, Edit, EnemyData, GameTables, ItemData, TextRow, ThingTable, WeaponData } from "./types";

/** What the studio has a form for, besides rooms. */
export const THING_TABLES: readonly ThingTable[] = ["enemies", "weapons", "items", "classes"];

interface Rows {
  enemies: EnemyData;
  weapons: WeaponData;
  items: ItemData;
  classes: ClassData;
}
/** As its file has it. Anything may be missing. */
export const thingAt = <T extends ThingTable>(data: GameTables, table: T, id: string): Rows[T] => tableOf(tableOf(data[table])[id]);

export const inGame = (data: GameTables, ...path: string[]): unknown => valueAt(data[GAME], path);
const gameEdit = (data: GameTables, path: readonly string[], value: unknown): Edit => dataEdit(data, GAME, path, value);

/** The ids of a small table of data/game.json whose value is this one: the classes that start with a weapon. */
export const keysWith = (data: GameTables, table: string, id: string): string[] =>
  Object.entries(tableOf(inGame(data, table))).filter(([, value]) => value === id).map(([key]) => key);

// Where enemies appear

const groupsOf = (data: GameTables, area: string): readonly unknown[] => listOf(valueAt(data.areas, [area, "groups"]));
const enemiesOf = (group: unknown) => textsOf(tableOf(group).enemies);

export const areasWith = (data: GameTables, enemy: string): string[] => idsOf(data.areas).filter((area) => groupsOf(data, area).some((group) => enemiesOf(group).includes(enemy)));
export const roomsWith = (data: GameTables, boss: string): string[] => idsOf(data.rooms).filter((room) => valueAt(data.rooms, [room, "boss"]) === boss);
/** The enemies that call this one. */
export const callersOf = (data: GameTables, enemy: string): string[] => idsOf(data.enemies).filter((id) => textsOf(thingAt(data, "enemies", id).summons?.enemies).includes(enemy));

/** By itself: a group of one. */
export const joinArea = (data: GameTables, enemy: string, area: string): Edit[] => [dataEdit(data, "areas", [area, "groups"], [...groupsOf(data, area), { enemies: [enemy] }])];
/** The groups it was in go on without it. */
export const leaveArea = (data: GameTables, enemy: string, area: string): Edit[] => {
  const groups = groupsOf(data, area)
    .map((group) => (enemiesOf(group).includes(enemy) ? { ...tableOf(group), enemies: enemiesOf(group).filter((id) => id !== enemy) } : group))
    .filter((group) => enemiesOf(group).length > 0);
  return [dataEdit(data, "areas", [area, "groups"], groups)];
};

/** Who it calls when it is hurt. Without anyone, it calls nobody and its line goes too. */
export function setSummons(data: GameTables, texts: readonly TextRow[], langs: readonly string[], id: string, summons: EnemyData["summons"] | null): Edit[] {
  const isOver = !summons?.enemies?.length;
  return [dataEdit(data, "enemies", [id, "summons"], isOver ? null : summons), ...(isOver ? withoutWords(texts, langs, ["content", "summons", id]) : [])];
}

// The shop

const FIRST_PRICE = 50;

/** `null`: the shop doesn't have it. */
export function sellTo(data: GameTables, weapon: string, buyer: string | null): Edit[] {
  const price = inGame(data, "shopWeapons", weapon, "price") ?? inGame(data, "starterWeaponValues", weapon) ?? FIRST_PRICE;
  return [gameEdit(data, ["shopWeapons", weapon], buyer === null ? null : { price, class: buyer })];
}
export const setInGame = (data: GameTables, path: readonly string[], value: unknown): Edit[] => [gameEdit(data, path, value)];

/** The dice of a potion. A description that says them changes with them. */
export function setEffect(data: GameTables, texts: readonly TextRow[], id: string, kind: "hp" | "mp", dice: string | null): Edit[] {
  const { hp, mp } = thingAt(data, "items", id).effect ?? {};
  const old = kind === "hp" ? hp : mp;
  const edits = [dataEdit(data, "items", [id, "effect", kind], dice)];
  if (!old || !dice || hp === mp) return edits;
  const said = new RegExp(`(?<!\\d)${old.replace(/[+]/g, "\\$&")}(?![\\d+-])`, "g");
  const path = ["content", "items", id, "description"];
  const words = Object.entries(texts.find((row) => row.path.join("\n") === path.join("\n"))?.values ?? {});
  return [...edits, ...words.flatMap(([lang, text]): Edit[] => (typeof text === "string" ? [{ file: textsFile(lang), path, value: text.replace(said, dice), was: text }] : []))].filter(changesSomething);
}

// New ones

/** For the first one of its table: the others start like one that is there. */
const PLAIN: { readonly [T in ThingTable]: Rows[T] } = {
  enemies: { hp: 8, ac: 12, initiative: 0, attack: { bonus: 3, damage: "1d6", count: 1 }, saves: { dex: 0, con: 0, wis: 0 }, xpReward: 25, goldReward: 3 },
  weapons: { damage: "1d6" },
  items: { type: "potion", effect: { hp: "2d4+2" } },
  classes: { hitDie: 8, initiative: 1, armor: [[1, 14]] },
};

export interface NewThing {
  table: ThingTable;
  id: string;
  /** By language. */
  names: Readonly<Record<string, string>>;
  /** It starts with the numbers of this one. */
  like: string | undefined;
}

/** The ids a new one can't have: an old id still leads saved games to the one that replaced it. */
export const takenIds = (data: GameTables, table: ThingTable): string[] => [...idsOf(data[table]), ...(table === "enemies" ? idsOf(inGame(data, "renamedEnemies")) : [])];

export function addThing(data: GameTables, texts: readonly TextRow[], { table, id, names, like }: NewThing): Edit[] {
  // One of each is special; a copy isn't.
  const { boss: _, summons: __, legendary: ___, ...row } = { ...(like === undefined ? PLAIN[table] : thingAt(data, table, like)) } as EnemyData & WeaponData;
  const description = like === undefined ? undefined : texts.find(({ path }) => path.join("\n") === ["content", table, like, "description"].join("\n"));
  const words = Object.entries(names).flatMap(([lang, written]): Edit[] => {
    const name = written.trim();
    if (!name) return [];
    const said = description?.values[lang];
    return [{ file: textsFile(lang), path: ["content", table, id], value: table === "items" ? { name, ...(said && { description: said }) } : name, was: null }];
  });
  const weapon = (kind: string) => (like === undefined ? undefined : inGame(data, kind, like));
  const weapons =
    table === "classes"
      ? ([["starterWeapons", weapon("starterWeapons") ?? idsOf(data.weapons)[0]], ["legendaryWeapons", weapon("legendaryWeapons")]] as const).flatMap(([kind, own]) => (own === undefined ? [] : [gameEdit(data, [kind, id], own)]))
      : [];
  return [dataEdit(data, table, [id], row), ...weapons, ...words];
}

// Taking them out

/** What needs it, so it can't go yet. */
export interface Blocker {
  why: "starts" | "carried" | "found" | "last" | "spells" | "skills" | "checks";
  ids: readonly string[];
}

const rowsWith = (table: unknown, isIt: (row: Readonly<Record<string, unknown>>) => boolean): string[] => idsOf(table).filter((id) => isIt(tableOf(tableOf(table)[id])));

export function blockersOf(data: GameTables, table: ThingTable, id: string): Blocker[] {
  const found: Record<ThingTable, () => Blocker[]> = {
    enemies: () => [],
    weapons: () => [{ why: "starts", ids: keysWith(data, "starterWeapons", id) }],
    items: () => [
      { why: "carried", ids: inGame(data, "potionItem") === id ? [id] : [] },
      { why: "found", ids: rowsWith(data.features, ({ rewards }) => listOf(rewards).some((reward) => tableOf(reward).item === id)) },
    ],
    classes: () => [
      { why: "last", ids: idsOf(data.classes).length === 1 ? [id] : [] },
      { why: "spells", ids: rowsWith(data.spells, (spell) => spell.class === id) },
      { why: "skills", ids: rowsWith(data.skills, (skill) => skill.class === id) },
      { why: "checks", ids: rowsWith(data.checks, (check) => check.expert === id) },
    ],
  };
  return found[table]().filter(({ ids }) => ids.length > 0);
}

/** With everything that is only about it: its texts, its price, its place in the groups. */
export function removeThing(data: GameTables, texts: readonly TextRow[], langs: readonly string[], table: ThingTable, id: string): Edit[] {
  const about = (name: string, ids: readonly string[]) => ids.map((key) => gameEdit(data, [name, key], null));
  const own: Record<ThingTable, () => Edit[]> = {
    enemies: () => {
      const titles = keysWith(data, "titles", id);
      return [
        ...areasWith(data, id).flatMap((area) => leaveArea(data, id, area)),
        ...roomsWith(data, id).map((room) => dataEdit(data, "rooms", [room, "boss"], null)),
        ...callersOf(data, id).filter((caller) => caller !== id).flatMap((caller) => {
          const { summons } = thingAt(data, "enemies", caller);
          return setSummons(data, texts, langs, caller, { ...summons, enemies: textsOf(summons?.enemies).filter((called) => called !== id) });
        }),
        ...about("titles", titles),
        ...titles.flatMap((title) => withoutWords(texts, langs, ["content", "titles", title])),
        ...about("renamedEnemies", keysWith(data, "renamedEnemies", id)),
        ...withoutWords(texts, langs, ["content", "summons", id]),
      ];
    },
    weapons: () => [...about("legendaryWeapons", keysWith(data, "legendaryWeapons", id)), ...about("shopWeapons", [id]), ...about("starterWeaponValues", [id])],
    items: () => about("shopItems", [id]),
    classes: () => [
      ...about("starterWeapons", [id]),
      ...about("legendaryWeapons", [id]),
      ...about("shopWeapons", rowsWith(inGame(data, "shopWeapons"), (sold) => sold.class === id)),
    ],
  };
  // The names a language says another way for each gender.
  const genders = [...new Set(texts.filter(({ path }) => path[1] === "byGender" && path[3] === table && path[4] === id).map(({ path }) => path[2] ?? ""))];
  const byGender = genders.flatMap((gender) => withoutWords(texts, langs, ["content", "byGender", gender, table, id]));
  return [...own[table](), ...withoutWords(texts, langs, ["content", table, id]), ...byGender, dataEdit(data, table, [id], null)].filter(changesSomething);
}
