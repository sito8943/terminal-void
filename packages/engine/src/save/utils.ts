// Validation of external save data. Every parser returns null on invalid input.
// Older formats name content ("War Hammer"); they are migrated to ids ("war_hammer").

import { canReceive, createItem, genderOf, raceOf, receive } from "../character";
import { withRace } from "../character/utils";
import { flat } from "../dice";
import { entryOf, type GameData } from "../game-data";
import type { QuestProgress } from "../quests/types";
import { sellPrice } from "../shop";
import { maxHp, maxMp, xpToNextLevel } from "../stats";
import type { BagItem, Character, ClassStats, Dice, GameState, Item, Message, Potion, Weapon } from "../types";
import { ADDED_PARAMS, OLD_XP_PER_LEVEL, TONES } from "./constants";
import type { Obj } from "./types";

export const isObject = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);
export const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
export const isStr = (v: unknown): v is string => typeof v === "string";

/** "War Hammer" → "war_hammer". */
export const toId = (name: string): string => name.trim().toLowerCase().replace(/\s+/g, "_");

/** `id`, or an id derived from a legacy `name`. */
const idOf = (v: Obj): string | null => (isStr(v.id) ? v.id : isStr(v.name) ? toId(v.name) : null);

/** The class's current stats, so older saves get balance changes too. Null for unknown classes. */
export function parseStats(game: GameData, v: unknown): ClassStats | null {
  const id = isObject(v) ? idOf(v) : null;
  // As it is first: a game's own ids may have capitals. Old saves have the name ("Warrior").
  const stats = id ? (entryOf(game.classes, id) ?? entryOf(game.classes, toId(id))) : undefined;
  return stats ? { ...stats } : null;
}

export function parseDice(v: unknown): Dice | null {
  if (!isObject(v) || !isNum(v.count) || !isNum(v.sides) || !isNum(v.bonus)) return null;
  return { count: v.count, sides: v.sides, bonus: v.bonus };
}

/** Dice, or a flat number from an old save. */
const parseAmount = (v: unknown): Dice | null => (isNum(v) ? flat(v) : parseDice(v));

/** The game's own item, as it is now. */
const knownItem = (game: GameData, id: string | null): Item | undefined => (id !== null && entryOf(game.items, id) ? createItem(game, id) : undefined);

/** Known weapons load as they are now (dice and bonuses), so older saves get balance changes too. */
export function parseWeapon(game: GameData, v: unknown): Weapon | null {
  if (!isObject(v)) return null;
  const id = idOf(v);
  const known = knownItem(game, id);
  const damage = parseAmount(v.damage);
  if (!id || !damage) return null;
  return known?.type === "weapon" ? known : { id, type: "weapon", damage };
}

/** The bag's weapons. Missing in older saves; broken or repeated ones are left out. */
export function parseSpareWeapons(game: GameData, v: unknown, equipped: Weapon): Weapon[] {
  if (!Array.isArray(v)) return [];
  const seen = new Set([equipped.id]);
  return v.map((w) => parseWeapon(game, w)).filter((w): w is Weapon => w !== null && !seen.has(w.id) && !!seen.add(w.id));
}

/** Known potions load as they are now, like weapons. */
export function parsePotion(game: GameData, v: unknown): Potion | null {
  if (!isObject(v) || v.type !== "potion" || !isObject(v.effect)) return null;
  const id = idOf(v);
  if (!id) return null;
  const known = knownItem(game, id);
  if (known?.type === "potion") return known;
  const hp = v.effect.hp === undefined ? null : parseAmount(v.effect.hp);
  const mp = v.effect.mp === undefined ? null : parseAmount(v.effect.mp);
  return { id, type: "potion", effect: { ...(hp && { hp }), ...(mp && { mp }) } };
}

/** A bag item: a potion (known or not), or a throwable the game still has. */
function parseBagItem(game: GameData, v: unknown): BagItem | null {
  if (isObject(v) && v.type === "throwable") {
    const known = knownItem(game, idOf(v));
    return known?.type === "throwable" ? known : null;
  }
  return parsePotion(game, v);
}

/** Known enemies become ids (and replaced ones, the current one); unknown names (e.g. D&D API monsters) are kept as-is. */
const enemyRef = (game: GameData, name: string): string => {
  if (entryOf(game.enemies, name)) return name;
  const id = toId(name);
  if (entryOf(game.enemies, id)) return id;
  const renamed = entryOf(game.renamedEnemies ?? {}, id);
  return renamed && entryOf(game.enemies, renamed) ? renamed : name;
};

/** The room a save names, with the id it has now. Anything else stays as it is. */
export const roomRef = (game: GameData, v: unknown): unknown => (isStr(v) ? (entryOf(game.renamedRooms ?? {}, v) ?? v) : v);

/**
 * Before v5 heroes had about ten times the HP and leveled up with much less XP: they keep their level and the same
 * progress to the next one, and wake up with full HP and MP.
 */
export function rescale(game: GameData, c: Character): Character {
  const level = Math.min(Math.max(Math.floor(c.level), 1), game.rules.maxLevel);
  const needed = xpToNextLevel(game, level);
  const progress = Math.min(Math.max(c.xp / (OLD_XP_PER_LEVEL * c.level), 0), 1);
  const xp = Number.isFinite(needed) ? Math.min(Math.floor(progress * needed), needed - 1) : 0;
  return { ...c, level, xp, hp: maxHp(game, c.stats, level), mp: maxMp(game, c.stats, level) };
}

/** Heroes who beat a boss before it dropped a weapon get it now. One that can be sold may just be sold already. */
function withBossDrops(game: GameData, c: Character): Character {
  const sure = c.defeatedEnemies.map((id) => entryOf(game.enemies, id)).flatMap((e) => (e?.boss ? (e.drops ?? []).filter(({ chance }) => chance >= 1) : []));
  return sure.reduce((hero, { item: key }) => {
    const item = createItem(game, key);
    return item.type === "weapon" && sellPrice(game, item) === null && canReceive(hero, item) ? receive(hero, item) : hero;
  }, c);
}

export function parseCharacter(game: GameData, v: unknown): Character | null {
  if (!isObject(v) || !isStr(v.name)) return null;
  const cls = parseStats(game, v.stats);
  const weapon = parseWeapon(game, v.weapon);
  if (!cls || !weapon || !Array.isArray(v.inventory)) return null;
  const inventory = v.inventory.map((i) => parseBagItem(game, i));
  if (inventory.some((i) => i === null)) return null;
  if (![v.level, v.hp, v.mp, v.xp, v.gold].every(isNum)) return null;
  if (!Array.isArray(v.defeatedEnemies) || !v.defeatedEnemies.every(isStr)) return null;
  // Heroes from before the game had races (or whose race is gone) get the default one.
  const race = raceOf(game, isStr(v.race) ? v.race : undefined);
  // The same with the gender.
  const gender = genderOf(game, isStr(v.gender) ? v.gender : undefined);
  const stats = withRace(cls, race);
  const character: Character = {
    name: v.name,
    ...(race && { race: race.id }),
    ...(gender && { gender: gender.id }),
    stats,
    weapon,
    spareWeapons: parseSpareWeapons(game, v.spareWeapons, weapon),
    inventory: inventory as BagItem[],
    level: v.level as number,
    // The class and race are the game's of now (their stats may have changed): no more HP than they give.
    hp: Math.min(v.hp as number, maxHp(game, stats, v.level as number)),
    mp: v.mp as number,
    xp: v.xp as number,
    gold: v.gold as number,
    defeatedEnemies: [...new Set((v.defeatedEnemies as string[]).map((name) => enemyRef(game, name)))].toSorted(),
  };
  return withBossDrops(game, character);
}

/** Gives old log messages the params they didn't have. */
const withNewParams = (m: unknown): unknown => {
  if (!isObject(m) || !isStr(m.key) || !isObject(m.params)) return m;
  const added = entryOf(ADDED_PARAMS, m.key);
  return added ? { ...m, params: { ...added, ...m.params } } : m;
};

/** A name in a message, as it is written now: renamed rooms, weapons (they had a name of their own before they were items) and enemies' skills. */
const nameNow = (game: GameData, p: unknown): unknown => {
  if (!isObject(p)) return p;
  if (p.ref === "room") return { ...p, id: roomRef(game, p.id) };
  // Enemies' skills were a table of their own.
  if (p.ref === "enemySkill") return { ...p, ref: "skill" };
  return p.ref === "weapon" ? { ...p, ref: "item" } : p;
};

const withNamesNow = (game: GameData, m: unknown): unknown => {
  if (!isObject(m) || !isObject(m.params)) return m;
  const params = Object.entries(m.params).map(([key, p]) => [key, nameNow(game, p)]);
  return { ...m, params: Object.fromEntries(params) };
};

/** Keeps only well-formed log messages (key + params object + known tone). */
export function parseLog(game: GameData, v: unknown): Message[] {
  if (!Array.isArray(v)) return [];
  return v.map((m) => withNamesNow(game, withNewParams(m))).filter(
    (m): m is Message =>
      isObject(m) && isStr(m.key) && isObject(m.params) && (TONES as readonly unknown[]).includes(m.tone),
  );
}

/** Python midterm save (snake_case, Character.to_dict). */
export function fromPythonSave(game: GameData, d: Obj): Character | null {
  const c = d.cclass;
  if (!isObject(c) || !isObject(d.inventory)) return null;
  const level = isNum(d.level) ? d.level : 1;
  const items = Array.isArray(d.inventory.items) ? d.inventory.items : [];

  const imported = parseCharacter(game, {
    name: d.name,
    stats: { name: c.name },
    weapon: d.weapon,
    inventory: items.map((i: unknown) => (isObject(i) ? { name: i.name, type: i.item_type, effect: i.effect } : null)),
    level,
    hp: 0,
    mp: 0,
    xp: isNum(d.xp) ? d.xp : 0,
    gold: isNum(d.gold) ? d.gold : 0,
    defeatedEnemies: Array.isArray(d.defeated_enemies) ? d.defeated_enemies : [],
  });
  return imported && rescale(game, imported);
}

type Quests = Pick<GameState, "quests" | "questsDone" | "declined" | "offer">;

const isStrings = (v: unknown): v is string[] => Array.isArray(v) && v.every(isStr);

/** One quest's progress, fitted to the objectives the quest has now. Null if it isn't one. */
function parseProgress(objectives: number, v: unknown): QuestProgress | null {
  if (!isObject(v) || !Array.isArray(v.met) || !v.met.every((m) => typeof m === "boolean") || !Array.isArray(v.kills) || !v.kills.every(isNum)) return null;
  const { met, kills } = v;
  return { met: Array.from({ length: objectives }, (_, i) => met[i] === true), kills: Array.from({ length: objectives }, (_, i) => (kills[i] as number | undefined) ?? 0) };
}

/** The quest fields of a save (all missing in older ones). Null if one has a wrong shape; quests the game no longer has are dropped. */
export function parseQuests(game: GameData, data: Obj): Quests | null {
  const { quests = {}, questsDone = [], declined = [], offer } = data;
  if (!isObject(quests) || !isStrings(questsDone) || !isStrings(declined)) return null;
  if (offer !== undefined && !(isObject(offer) && isStr(offer.npc) && isStr(offer.quest))) return null;
  const known = (ids: string[]) => [...new Set(ids)].filter((id) => entryOf(game.quests ?? {}, id) !== undefined);
  const done = known(questsDone);
  const active = Object.entries(quests).flatMap(([id, value]) => {
    const quest = entryOf(game.quests ?? {}, id);
    return quest && !done.includes(id) ? [[id, parseProgress(quest.objectives.length, value)] as const] : [];
  });
  if (active.some(([, progress]) => progress === null)) return null;
  const notNow = known(declined);
  const offered = offer && { npc: offer.npc as string, quest: offer.quest as string };
  // The offer stands only if that NPC still gives the quest and the hero neither has it nor did it.
  const stands = offered && entryOf(game.npcs ?? {}, offered.npc)?.quests?.includes(offered.quest) && known([offered.quest]).length > 0 && !done.includes(offered.quest) && !active.some(([id]) => id === offered.quest);
  return {
    ...(active.length > 0 && { quests: Object.fromEntries(active) as Record<string, QuestProgress> }),
    ...(done.length > 0 && { questsDone: done }),
    ...(notNow.length > 0 && { declined: notNow }),
    ...(stands && { offer: offered }),
  };
}
