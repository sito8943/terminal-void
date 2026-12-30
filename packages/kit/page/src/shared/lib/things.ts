import { enemyGroupsOf, roomsIn, scenariosIn, setGroups } from "./areas";
import { blocksWithoutType, withoutForm, withoutSharing, withoutSpellBonus, withoutStatInRules } from "./blocks";
import { BUILT_IN_CONDITIONS, skillsWith, spellsWith, withoutCondition } from "./conditions";
import { changesSomething, dataEdit, GAME, idsOf, listOf, tableOf, textsOf, valueAt } from "./data";
import { isTable } from "./menus";
import { textsFile, withoutWords } from "./texts";
import type { CheckData, CheckLevel, StatData, AreaData, ClassData, ConditionData, DamagePartData, DamageTypeData, OtherAttack, Defense, DefensesData, DropData, Edit, EnemyData, MechanicCost, MechanicData, MechanicWhen, EnemyTypeData, GameTables, GroupData, ItemData, ItemType, NpcData, RaceData, ScenarioData, SkillCost, SkillData, SpellData, TextRow, ThingTable } from "./types";

/** What the studio has a form for, besides rooms. */
export const THING_TABLES: readonly ThingTable[] = ["areas", "scenarios", "npcs", "enemies", "skills", "spells", "items", "classes", "races", "genders", "stats", "checks", "damageTypes", "enemyTypes", "conditions"];
/** Games may not have these files: a missing one is an empty table, and the first row creates it. */
export const OPTIONAL_TABLES: readonly ThingTable[] = ["stats", "checks", "damageTypes", "enemyTypes", "races", "genders", "conditions", "npcs"];

interface Rows {
  areas: AreaData;
  scenarios: ScenarioData;
  npcs: NpcData;
  enemies: EnemyData;
  skills: SkillData;
  spells: SpellData;
  items: ItemData;
  classes: ClassData;
  races: RaceData;
  /** Only an id: its name is in the texts. */
  genders: Readonly<Record<string, unknown>>;
  stats: StatData;
  checks: CheckData;
  damageTypes: DamageTypeData;
  enemyTypes: EnemyTypeData;
  conditions: ConditionData;
}
/** As its file has it. Anything may be missing. */
export const thingAt = <T extends ThingTable>(data: GameTables, table: T, id: string): Rows[T] => tableOf(tableOf(data[table])[id]);

export const inGame = (data: GameTables, ...path: string[]): unknown => valueAt(data[GAME], path);
export const gameEdit = (data: GameTables, path: readonly string[], value: unknown): Edit => dataEdit(data, GAME, path, value);

/** The ids of a small table of data/game.json whose value is this one: the classes that start with a weapon. */
export const keysWith = (data: GameTables, table: string, id: string): string[] =>
  Object.entries(tableOf(inGame(data, table))).filter(([, value]) => value === id).map(([key]) => key);

// Where enemies appear

const enemiesOf = (group: GroupData) => textsOf(group.enemies);

export const areasWith = (data: GameTables, enemy: string): string[] => idsOf(data.areas).filter((area) => enemyGroupsOf(data, area).some((group) => enemiesOf(group).includes(enemy)));
export const roomsWith = (data: GameTables, boss: string): string[] => idsOf(data.rooms).filter((room) => valueAt(data.rooms, [room, "boss"]) === boss);
/** The rooms with no boss yet, where one can wait. */
export const roomsWithoutBoss = (data: GameTables): string[] => idsOf(data.rooms).filter((room) => valueAt(data.rooms, [room, "boss"]) === undefined);
/** Puts the boss in that room, or (with `null`) takes the room's boss away. */
export const setBossOf = (data: GameTables, room: string, boss: string | null): Edit[] => [dataEdit(data, "rooms", [room, "boss"], boss)];

// People

/** What a person gives the first time heroes talk to them: the rewards of a feature, as the file has them. */
export const givesOf = (data: GameTables, npc: string): readonly Readonly<Record<string, unknown>>[] => listOf(thingAt(data, "npcs", npc).gives).map(tableOf);
export const setGives = (data: GameTables, npc: string, gives: readonly Readonly<Record<string, unknown>>[]): Edit[] => [dataEdit(data, "npcs", [npc, "gives"], gives.length > 0 ? gives : null)];
/** The items a person sells, in the order they were added. */
export const shopOf = (data: GameTables, npc: string): readonly string[] => textsOf(thingAt(data, "npcs", npc).shop);
/** Sets what a person sells; with nothing left, they have no shop (and the field goes). */
export const setShop = (data: GameTables, npc: string, items: readonly string[]): Edit[] => [dataEdit(data, "npcs", [npc, "shop"], items.length > 0 ? items : null)];
/** The people standing in a room. */
export const npcsIn = (data: GameTables, room: string): string[] => rowsWith(data.npcs, (row) => row.room === room);

// Skills

export const SKILL_COSTS: readonly SkillCost[] = ["action", "bonus", "free", "passive", "reaction"];
const SUMMON = "summon";
export const calledBy = (data: GameTables, skill: string): readonly string[] => listOf(thingAt(data, "skills", skill).effects).flatMap((effect) => textsOf(tableOf(effect).enemies));
/** The skills that call this enemy. */
export const callersOf = (data: GameTables, enemy: string): string[] => idsOf(data.skills).filter((id) => calledBy(data, id).includes(enemy));

/** Who a skill calls. The rest of what it does stays. */
export function setCalled(data: GameTables, skill: string, enemies: readonly string[]): Edit[] {
  const others = listOf(thingAt(data, "skills", skill).effects).filter((effect) => tableOf(effect).do !== SUMMON);
  return [dataEdit(data, "skills", [skill, "effects"], [...others, ...(enemies.length > 0 ? [{ do: SUMMON, enemies }] : [])])];
}

export const skillsOf = (data: GameTables, enemy: string): readonly string[] => textsOf(thingAt(data, "enemies", enemy).skills);
/** The enemies that have this skill, in their list or in a mechanic. */
export const enemiesWith = (data: GameTables, skill: string): string[] =>
  idsOf(data.enemies).filter((id) => skillsOf(data, id).includes(skill) || mechanicsOf(data, id).some((m) => m.use === skill));
export const spellsOf = (data: GameTables, enemy: string): readonly string[] => textsOf(thingAt(data, "enemies", enemy).spells);
/** The enemies that cast this spell, in their list or in a mechanic. */
export const castersOf = (data: GameTables, spell: string): string[] =>
  idsOf(data.enemies).filter((id) => spellsOf(data, id).includes(spell) || mechanicsOf(data, id).some((m) => m.cast === spell));

// Spells that call others

export const summonedBy = (data: GameTables, spell: string): readonly string[] => textsOf(thingAt(data, "spells", spell).summon);
/** The first one it calls makes it a spell on itself. None: it calls nobody. */
export const setSummon = (data: GameTables, spell: string, enemies: readonly string[]): Edit[] => [
  dataEdit(data, "spells", [spell, "summon"], enemies.length > 0 ? enemies : null),
  ...(enemies.length > 0 && summonedBy(data, spell).length === 0 ? [dataEdit(data, "spells", [spell, "target"], "self")] : []),
];
/** The spells that call this enemy. */
export const spellCallersOf = (data: GameTables, enemy: string): string[] => idsOf(data.spells).filter((id) => summonedBy(data, id).includes(enemy));

// Mechanics

/**
 * The conditions of a mechanic, in the order of the form: how each is written and what its field is. To add one, a line here,
 * its words in `WORDS.things.enemy.mechanic.when` and the condition in the engine.
 */
export const MECHANIC_CONDITIONS: readonly { key: keyof MechanicWhen; kind: "share" | "number" | "switch"; min?: number; max?: number }[] = [
  { key: "hpBelow", kind: "share" },
  { key: "fromRound", kind: "number", min: 1, max: 99 },
  { key: "mpAtLeast", kind: "number", min: 0, max: 999 },
  { key: "alone", kind: "switch" },
];
export const MECHANIC_COSTS: readonly MechanicCost[] = ["free", "bonus", "action"];

export const mechanicsOf = (data: GameTables, enemy: string): readonly MechanicData[] => listOf(thingAt(data, "enemies", enemy).mechanics).map((m) => tableOf(m) as MechanicData);
export const setMechanics = (data: GameTables, enemy: string, mechanics: readonly MechanicData[]): Edit[] => [dataEdit(data, "enemies", [enemy, "mechanics"], mechanics.length > 0 ? mechanics : null)];

/** One condition changed; empty (or off) takes it out. */
export function withCondition(mechanic: MechanicData, key: keyof MechanicWhen, value: number | boolean | null): MechanicData {
  const { [key]: _, ...rest } = mechanic.when ?? {};
  return { ...mechanic, when: value === null || value === false ? rest : { ...rest, [key]: value } };
}
/** What a mechanic triggers, as one value for a select: `cast:<spell>` or `use:<skill>`. */
export const triggerOf = (mechanic: MechanicData): string => (mechanic.cast !== undefined ? `cast:${mechanic.cast}` : mechanic.use !== undefined ? `use:${mechanic.use}` : "");
export function withTrigger(mechanic: MechanicData, trigger: string): MechanicData {
  const { cast: _, use: __, ...rest } = mechanic;
  const [kind, ...id] = trigger.split(":");
  return kind === "cast" ? { ...rest, cast: id.join(":") } : kind === "use" ? { ...rest, use: id.join(":") } : rest;
}
/** Empty is the default: once, free. */
export const withUses = (mechanic: MechanicData, uses: number | null): MechanicData => {
  const { uses: _, ...rest } = mechanic;
  return uses === null || uses === 1 ? rest : { ...rest, uses };
};
export const withCost = (mechanic: MechanicData, cost: string): MechanicData => {
  const { cost: _, ...rest } = mechanic;
  return cost === "" || cost === "free" ? rest : { ...rest, cost: cost as MechanicCost };
};
export const withPays = (mechanic: MechanicData, pays: boolean): MechanicData => {
  const { pays: _, ...rest } = mechanic;
  return pays ? { ...rest, pays } : rest;
};
/** What a new mechanic starts with: the first spell, so it is valid. */
export const newMechanic = (data: GameTables): MechanicData => {
  const spell = idsOf(data.spells)[0];
  const skill = idsOf(data.skills)[0];
  return { when: {}, ...(spell !== undefined ? { cast: spell } : skill !== undefined ? { use: skill } : {}) };
};
export const setSpells = (data: GameTables, enemy: string, spells: readonly string[]): Edit[] => [dataEdit(data, "enemies", [enemy, "spells"], spells.length > 0 ? spells : null)];

/** Without a table of stats, the saves are these three. */
export const PLAIN_SAVES = ["dex", "con", "wis"] as const;

/** The saves of the game: its stats, in the order of their table, or the plain three. */
export const savesIn = (data: GameTables): readonly string[] => {
  const stats = idsOf(data.stats);
  return stats.length > 0 ? stats : PLAIN_SAVES;
};
/** The saves a class or an enemy is good at. */
export const savesOf = (data: GameTables, table: "classes" | "enemies", id: string): readonly string[] => {
  const all = savesIn(data);
  return textsOf(thingAt(data, table, id).saves).filter((save) => all.includes(save));
};
/** Written in the order of the game's saves; none: gone from the file. */
export const setSaves = (data: GameTables, table: "classes" | "enemies", id: string, saves: readonly string[]): Edit[] => {
  const kept = savesIn(data).filter((save) => saves.includes(save));
  return [dataEdit(data, table, [id, "saves"], kept.length > 0 ? kept : null)];
};
/** The scenarios an enemy comes to; none means every scenario of its areas. */
export const scenariosOfEnemy = (data: GameTables, enemy: string): readonly string[] => textsOf(thingAt(data, "enemies", enemy).scenarios);
export const setScenariosOf = (data: GameTables, enemy: string, scenarios: readonly string[]): Edit[] => [dataEdit(data, "enemies", [enemy, "scenarios"], scenarios.length > 0 ? scenarios : null)];
/** The enemies that list this scenario. */
export const enemiesIn = (data: GameTables, scenario: string): string[] => idsOf(data.enemies).filter((enemy) => scenariosOfEnemy(data, enemy).includes(scenario));

export const setSkills = (data: GameTables, enemy: string, skills: readonly string[]): Edit[] => [dataEdit(data, "enemies", [enemy, "skills"], skills.length > 0 ? skills : null)];

// Damage types and enemy types

export const DEFENSES: readonly Defense[] = ["weak", "resists", "immune", "absorbs"];
/** The tables whose rows have the four lists. */
export type Defended = "enemies" | "enemyTypes" | "races" | "conditions";
/** The damage type ids of a list, or of a table of percents by type (weak, resists). */
const listAt = (row: DefensesData, key: Defense | "stoppedBy"): readonly string[] => {
  const value = (row as Record<string, unknown>)[key];
  return isTable(value) ? Object.keys(value) : textsOf(value);
};

/** The lists that can say how much, by type. */
export type AmountDefense = "weak" | "resists";
export const isAmount = (kind: Defense): kind is AmountDefense => kind === "weak" || kind === "resists";

/** What the game's rule (`rules.damage`) gives every type of a list, in percent: weak 2 → 100 more, resists 0.5 → 50 less. */
export function rulePercentOf(data: GameTables, kind: AmountDefense): number {
  const { weak, resists } = tableOf(tableOf(data.rules).damage);
  return Math.round(kind === "weak" ? ((typeof weak === "number" ? weak : 2) - 1) * 100 : (1 - (typeof resists === "number" ? resists : 0.5)) * 100);
}

export const defensesOf = (data: GameTables, table: Defended, id: string, kind: Defense): readonly string[] => listAt(thingAt(data, table, id), kind);

/** The percent a weak or resists says for one type; undefined: the game's rule. */
export function defensePercentOf(data: GameTables, table: Defended, id: string, kind: AmountDefense, type: string): number | undefined {
  const own = tableOf(thingAt(data, table, id))[kind];
  const percent = isTable(own) ? own[type] : undefined;
  return typeof percent === "number" ? percent : undefined;
}

/**
 * How much of a hit of this type (or of the types of this group) it really takes, in percent, by its own weak and resists: as the
 * engine says, the type's own entries (in either list) replace all its group's, and its weak and resists multiply.
 */
export function takenPercentOf(data: GameTables, table: Defended, id: string, type: string): number {
  const group = groupOf(data, type);
  const percentIn = (kind: AmountDefense, one: string) => (defensesOf(data, table, id, kind).includes(one) ? (defensePercentOf(data, table, id, kind, one) ?? rulePercentOf(data, kind)) : undefined);
  const said = [type, ...(group === undefined ? [] : [group])]
    .map((one) => ({ weak: percentIn("weak", one), resists: percentIn("resists", one) }))
    .find(({ weak, resists }) => weak !== undefined || resists !== undefined);
  return Math.round(((100 + (said?.weak ?? 0)) * (100 - (said?.resists ?? 0))) / 100);
}

/** These types, each with its percent (`percents`, else what it has, else the rule's). A list while all are the rule's; none: gone from the file. */
function defenseValue(data: GameTables, table: Defended, id: string, kind: Defense, types: readonly string[], percents: Readonly<Record<string, number | undefined>> = {}): unknown {
  if (types.length === 0) return null;
  if (!isAmount(kind)) return types;
  const rule = rulePercentOf(data, kind);
  const each = types.map((type) => [type, type in percents ? (percents[type] ?? rule) : (defensePercentOf(data, table, id, kind, type) ?? rule)] as const);
  return each.every(([, percent]) => percent === rule) ? types : Object.fromEntries(each);
}

export const setDefenses = (data: GameTables, table: Defended, id: string, kind: Defense, types: readonly string[]): Edit[] => [dataEdit(data, table, [id, kind], defenseValue(data, table, id, kind, types))];

/** How much one type of a weak or resists: undefined goes back to the game's rule. */
export const setPercent = (data: GameTables, table: Defended, id: string, kind: AmountDefense, type: string, percent: number | undefined): Edit[] => [
  dataEdit(data, table, [id, kind], defenseValue(data, table, id, kind, defensesOf(data, table, id, kind), { [type]: percent })),
];
export const stoppedByOf = (data: GameTables, enemy: string): readonly string[] => listAt(thingAt(data, "enemies", enemy), "stoppedBy");
export const setStoppedBy = (data: GameTables, enemy: string, types: readonly string[]): Edit[] => [dataEdit(data, "enemies", [enemy, "stoppedBy"], types.length > 0 ? types : null)];

/** The enemies of this type. */
export const enemiesOfType = (data: GameTables, type: string): string[] => rowsWith(data.enemies, (enemy) => enemy.type === type);

/** What uses a damage type: weapons, spells, skills (their extra damage), enemies (their attack, their lists), enemy types and races (their lists). */
export interface DamageUsers {
  weapons: string[];
  spells: string[];
  skills: string[];
  enemies: string[];
  enemyTypes: string[];
  races: string[];
}
const KEYS: readonly (Defense | "stoppedBy")[] = [...DEFENSES, "stoppedBy"];
/** The damage types of an enemy's attacks: its own and those of its `or`. */
/** The damage types of extra damage. */
const partTypes = (parts: unknown): string[] => (Array.isArray(parts) ? parts.flatMap((part: Partial<DamagePartData>) => part.damageType ?? []) : []);
const typesOfAttack = ({ attack }: EnemyData): (string | undefined)[] => [attack?.damageType, ...partTypes(attack?.extraDamage), ...(attack?.or ?? []).flatMap((one) => [one.damageType, ...partTypes(one.extraDamage)])];
export function usersOfDamage(data: GameTables, type: string): DamageUsers {
  const lists = (row: DefensesData) => KEYS.some((key) => listAt(row, key).includes(type));
  return {
    weapons: rowsWith(data.items, (item) => item.damageType === type || partTypes(item.extraDamage).includes(type)),
    spells: rowsWith(data.spells, (spell: SpellData) => spell.damageType === type || partTypes(spell.extraDamage).includes(type) || spell.marks?.damageType === type),
    skills: rowsWith(data.skills, (skill: SkillData) => (skill.effects ?? []).some((block) => block.damageType === type || textsOf(block.types).includes(type))),
    enemies: rowsWith(data.enemies, (enemy) => typesOfAttack(enemy).includes(type) || lists(enemy)),
    enemyTypes: rowsWith(data.enemyTypes, lists),
    races: rowsWith(data.races, lists),
  };
}

/** One of an enemy's other attacks without a damage type: as its type, and in its extra damage. */
function attackWithout(one: OtherAttack, type: string): OtherAttack {
  const { damageType, extraDamage, ...rest } = one;
  const parts = (extraDamage ?? []).filter((part) => part.damageType !== type);
  return { ...rest, ...(damageType !== type && damageType !== undefined && { damageType }), ...(parts.length > 0 && { extraDamage: parts }) };
}

/** Its extra damage without the parts of a type; gone when none is left. */
function withoutPart(data: GameTables, table: "items" | "spells" | "enemies", path: readonly string[], parts: readonly DamagePartData[] | undefined, type: string): Edit[] {
  if (!partTypes(parts).includes(type)) return [];
  const left = (parts ?? []).filter((part) => part.damageType !== type);
  return [dataEdit(data, table, path, left.length > 0 ? left : null)];
}

/** Extra damage without a type of enemy; a part that was only against it goes: with no types left it would come against all. */
function partsWithoutFoe(parts: readonly DamagePartData[], foe: string): DamagePartData[] {
  return parts.flatMap((part) => {
    const left = part.against?.filter((one) => one !== foe);
    if (left?.length === part.against?.length) return [part];
    return left && left.length > 0 ? [{ ...part, against: left }] : [];
  });
}

/** A deleted type of enemy, out of the enemies and of the extra damage against it. */
function withoutEnemyType(data: GameTables, foe: string): Edit[] {
  const aimed = (table: "items" | "spells") =>
    idsOf(data[table]).flatMap((id) => {
      const parts: readonly DamagePartData[] = thingAt(data, table, id).extraDamage ?? [];
      if (!parts.some((part) => part.against?.includes(foe))) return [];
      const left = partsWithoutFoe(parts, foe);
      return [dataEdit(data, table, [id, "extraDamage"], left.length > 0 ? left : null)];
    });
  return [...enemiesOfType(data, foe).map((enemy) => dataEdit(data, "enemies", [enemy, "type"], null)), ...aimed("items"), ...aimed("spells")];
}

/** Takes it out of everything that uses it: the rest of each list stays. */
export function withoutDamageType(data: GameTables, type: string): Edit[] {
  const users = usersOfDamage(data, type);
  const lists = (table: Defended, ids: readonly string[]) =>
    ids.flatMap((id) => KEYS.filter((key) => listAt(thingAt(data, table, id), key).includes(type)).map((key) => {
      const left = listAt(thingAt(data, table, id), key).filter((one) => one !== type);
      return key === "stoppedBy" ? dataEdit(data, table, [id, key], left.length > 0 ? left : null) : dataEdit(data, table, [id, key], defenseValue(data, table, id, key, left));
    }));
  return [
    ...users.weapons.filter((item) => thingAt(data, "items", item).damageType === type).map((item) => dataEdit(data, "items", [item, "damageType"], null)),
    ...users.spells.filter((spell) => thingAt(data, "spells", spell).damageType === type).map((spell) => dataEdit(data, "spells", [spell, "damageType"], null)),
    ...users.skills.map((skill) => {
      const left = blocksWithoutType(thingAt(data, "skills", skill).effects ?? [], type);
      return dataEdit(data, "skills", [skill, "effects"], left.length > 0 ? left : null);
    }),
    ...users.spells.filter((spell) => thingAt(data, "spells", spell).marks?.damageType === type).map((spell) => dataEdit(data, "spells", [spell, "marks", "damageType"], null)),
    ...users.weapons.flatMap((item) => withoutPart(data, "items", [item, "extraDamage"], thingAt(data, "items", item).extraDamage, type)),
    ...users.spells.flatMap((spell) => withoutPart(data, "spells", [spell, "extraDamage"], thingAt(data, "spells", spell).extraDamage, type)),
    ...users.enemies.filter((enemy) => tableOf(thingAt(data, "enemies", enemy).attack).damageType === type).map((enemy) => dataEdit(data, "enemies", [enemy, "attack", "damageType"], null)),
    ...users.enemies.flatMap((enemy) => withoutPart(data, "enemies", [enemy, "attack", "extraDamage"], thingAt(data, "enemies", enemy).attack?.extraDamage, type)),
    ...users.enemies.flatMap((enemy) => {
      const or = thingAt(data, "enemies", enemy).attack?.or ?? [];
      return or.some((one) => one.damageType === type || partTypes(one.extraDamage).includes(type)) ? [dataEdit(data, "enemies", [enemy, "attack", "or"], or.map((one) => attackWithout(one, type)))] : [];
    }),
    ...lists("enemies", users.enemies),
    ...lists("enemyTypes", users.enemyTypes),
    ...lists("races", users.races),
    ...lists("conditions", idsOf(data.conditions)),
    // Its types stay, out of any group.
    ...typesInGroup(data, type).map((one) => dataEdit(data, "damageTypes", [one, "of"], null)),
  ];
}

// Damage groups

/** The types in a group (Physical: slashing, piercing…). */
export const typesInGroup = (data: GameTables, group: string): string[] => rowsWith(data.damageTypes, (row) => row.of === group);

/** The group a damage type is in, if any. */
export const groupOf = (data: GameTables, type: string): string | undefined => {
  const of = thingAt(data, "damageTypes", type).of;
  return typeof of === "string" ? of : undefined;
};

/**
 * Which of these damage types can go into `group` (null: out of any group): not one with types in it (a group is in none), not
 * the group itself, nor one already there.
 */
export const movableToGroup = (data: GameTables, types: readonly string[], group: string | null): string[] =>
  types.filter((type) => type !== group && typesInGroup(data, type).length === 0 && (groupOf(data, type) ?? null) !== group);

/** The groups these types can go into: the other types that are in no group themselves. */
export const groupsFor = (data: GameTables, types: readonly string[]): string[] => idsOf(data.damageTypes).filter((type) => !types.includes(type) && groupOf(data, type) === undefined);

/** Puts the types that can go into `group`, or out of any group with null. */
export const moveToGroup = (data: GameTables, types: readonly string[], group: string | null): Edit[] =>
  movableToGroup(data, types, group).map((type) => dataEdit(data, "damageTypes", [type, "of"], group));

/** A group only sorts types: what deals damage picks one of these. */
export const dealtTypesIn = (data: GameTables): string[] => idsOf(data.damageTypes).filter((type) => typesInGroup(data, type).length === 0);

// Stat scores

/** The tables that have scores: classes and enemies their own, races bonuses. */
export type ScoreTable = "classes" | "races" | "enemies";

/** The scores of a class or an enemy, or the bonuses of a race, by stat. */
export const scoresOf = (data: GameTables, table: ScoreTable, id: string): Readonly<Record<string, number>> => {
  const scores = tableOf(thingAt(data, table, id).stats);
  return Object.fromEntries(Object.entries(scores).filter((entry): entry is [string, number] => typeof entry[1] === "number"));
};

/** What a score adds to a roll, as in D&D: 10 and 11 add nothing. */
export const modifierOf = (score: number): number => Math.floor((score - 10) / 2);
/** "+3", "0" or "−1". */
export const signed = (n: number): string => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : "0");

/** One stat of a class or a race; with `null` it is gone from the file, and the last one takes `stats` with it. */
export function setScore(data: GameTables, table: ScoreTable, id: string, stat: string, value: number | null): Edit[] {
  const { [stat]: _, ...others } = scoresOf(data, table, id);
  const left = value === null ? others : { ...others, [stat]: value };
  return [dataEdit(data, table, [id, "stats"], Object.keys(left).length > 0 ? left : null)];
}

/** Takes an stat out of the scores, the bonuses and the good saves that name it. Spells that roll it stay: the checker flags them. */
export function withoutStat(data: GameTables, stat: string): Edit[] {
  const scores = (["classes", "races", "enemies"] as const).flatMap((table) => idsOf(data[table]).filter((id) => stat in scoresOf(data, table, id)).flatMap((id) => setScore(data, table, id, stat, null)));
  const saves = (["classes", "enemies"] as const).flatMap((table) => idsOf(data[table]).filter((id) => textsOf(thingAt(data, table, id).saves).includes(stat)).flatMap((id) => {
    const left = textsOf(thingAt(data, table, id).saves).filter((save) => save !== stat);
    return [dataEdit(data, table, [id, "saves"], left.length > 0 ? left : null)];
  }));
  return [...scores, ...saves, ...withoutStatInRules(data, stat)];
}

/** The ids of the game's other checks: what one can be opposed by. */
export const otherChecks = (data: GameTables, check: string): string[] => idsOf(data.checks).filter((one) => one !== check);

/** The lowest and the highest target of a check (a d20 roll). */
export const CHECK_TARGET = { min: 1, max: 30, plain: 13 } as const;

/** Takes a check out of what names it: the levels of classes and races, the bonuses of enemies, and the checks opposed by it. Skills that roll it stay: the checker flags them. */
export function withoutCheck(data: GameTables, check: string): Edit[] {
  const levels = (["classes", "races"] as const).flatMap((table) => idsOf(data[table]).filter((id) => check in tableOf(thingAt(data, table, id).checks)).map((id) => setCheckLevel(data, table, id, check, "none")));
  const bonuses = idsOf(data.enemies).filter((id) => check in tableOf(thingAt(data, "enemies", id).checks)).map((id) => {
    const { [check]: _, ...left } = tableOf(thingAt(data, "enemies", id).checks);
    return dataEdit(data, "enemies", [id, "checks"], Object.keys(left).length > 0 ? left : null);
  });
  const opposed = idsOf(data.checks).filter((one) => thingAt(data, "checks", one).opposedBy === check).map((one) => dataEdit(data, "checks", [one, "opposedBy"], null));
  return [...levels, ...bonuses, ...opposed];
}

// Where they appear

/** By itself: a group of one. */
export const joinArea = (data: GameTables, enemy: string, area: string): Edit[] => setGroups(data, area, [...enemyGroupsOf(data, area), { enemies: [enemy] }]);
/** The groups it was in go on without it. */
export const leaveArea = (data: GameTables, enemy: string, area: string): Edit[] => {
  const groups = enemyGroupsOf(data, area)
    .map((group) => (enemiesOf(group).includes(enemy) ? { ...group, enemies: enemiesOf(group).filter((id) => id !== enemy) } : group))
    .filter((group) => enemiesOf(group).length > 0);
  return setGroups(data, area, groups);
};

// Items

/** 0.125 ↔ 12.5, without the noise of decimals. */
export const percentOf = (share: number): number => Number((share * 100).toFixed(4));
export const shareOf = (percent: number): number => Number((percent / 100).toFixed(6));

export const ITEM_TYPES: readonly ItemType[] = ["weapon", "potion", "throwable"];
export const itemsOf = (data: GameTables, type: ItemType): string[] => idsOf(data.items).filter((id) => thingAt(data, "items", id).type === type);

export const dropsOf = (data: GameTables, enemy: string): readonly DropData[] => listOf(thingAt(data, "enemies", enemy).drops).map((drop) => tableOf(drop) as unknown as DropData);
/** The enemies that may leave this item. */
export const droppersOf = (data: GameTables, item: string): string[] => idsOf(data.enemies).filter((id) => dropsOf(data, id).some((drop) => drop.item === item));
export const setDrops = (data: GameTables, enemy: string, drops: readonly DropData[]): Edit[] => [dataEdit(data, "enemies", [enemy, "drops"], drops.length > 0 ? drops : null)];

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
const PLAIN = {
  areas: { levels: [1, 3], groups: [] },
  scenarios: {},
  npcs: {},
  enemies: { hp: 8, ac: 12, initiative: 0, attack: { bonus: 3, damage: "1d6", count: 1 }, xpReward: 25, goldReward: 3 },
  skills: { cost: "bonus", effects: [{ do: "heal", dice: "1d6" }] },
  spells: { target: "enemy", cost: 2, roll: "attack", power: "1d8" },
  weapon: { type: "weapon", damage: "1d6" },
  potion: { type: "potion", effect: { hp: "2d4+2" } },
  throwable: { type: "throwable", damage: "2d6" },
  classes: { hitDie: 8, armor: [[1, 12]] },
  races: {},
  genders: {},
  stats: {},
  checks: { target: CHECK_TARGET.plain },
  damageTypes: {},
  enemyTypes: {},
  conditions: {},
} satisfies Record<Exclude<ThingTable, "items"> | ItemType, object>;

export interface NewThing {
  table: ThingTable;
  id: string;
  /** By language. */
  names: Readonly<Record<string, string>>;
  /** It starts with the numbers of this one. */
  like: string | undefined;
  /** What an item is. */
  type?: ItemType | undefined;
  /** Where a scenario is. */
  area?: string | undefined;
  /** Where a person stands. */
  room?: string | undefined;
  /** The short names of an stat, by language. */
  shorts?: Readonly<Record<string, string>> | undefined;
}

/** Where data/game.json says which race or gender heroes have when they have none. */
export const DEFAULT_KEYS: Partial<Record<ThingTable, "defaultRace" | "defaultGender">> = { races: "defaultRace", genders: "defaultGender" };

/** The race or gender heroes have when they have none. */
export const isDefault = (data: GameTables, table: ThingTable, id: string): boolean => {
  const key = DEFAULT_KEYS[table];
  return key !== undefined && inGame(data, key) === id;
};
export const setDefault = (data: GameTables, table: ThingTable, id: string): Edit[] => {
  const key = DEFAULT_KEYS[table];
  return key === undefined ? [] : [gameEdit(data, [key], id)];
};

/** The subraces of a race (Wood Elf of Elf), in the file's order. */
export const subracesIn = (data: GameTables, race: string): string[] => rowsWith(data.races, (row) => row.of === race);

/** Heroes can be of this race: its own row says, not its race's (missing: yes). */
export const isPlayable = (data: GameTables, race: string): boolean => thingAt(data, "races", race).playable !== false;

/** The subraces a new hero picks from: while a race has some, heroes are of one of them. */
export const playableSubracesIn = (data: GameTables, race: string): string[] => subracesIn(data, race).filter((id) => isPlayable(data, id));
/** The race a subrace is of, if it is one. */
export const raceAbove = (data: GameTables, race: string): string | undefined => {
  const of = thingAt(data, "races", race).of;
  return typeof of === "string" ? of : undefined;
};

/** A subrace starts empty: only what makes it different goes in it. If its race was the default one, the default becomes it: a race with subraces can't be. */
export function addSubrace(data: GameTables, texts: readonly TextRow[], race: string, id: string, names: Readonly<Record<string, string>>): Edit[] {
  const [row, ...rest] = addThing(data, texts, { table: "races", id, names, like: undefined });
  const wasDefault = inGame(data, "defaultRace") === race;
  return [{ ...(row as Edit), value: { of: race } }, ...rest.filter(({ path }) => path[0] !== "defaultRace"), ...(wasDefault ? [gameEdit(data, ["defaultRace"], id)] : [])];
}

/** The ids a new one can't have: an old id still leads saved games to the one that replaced it. */
export const takenIds = (data: GameTables, table: ThingTable): string[] => [...idsOf(data[table]), ...(table === "enemies" ? idsOf(inGame(data, "renamedEnemies")) : [])];

/** What each table says besides the name: the others are only a name in the texts. */
export const TEXT_PARTS: Partial<Record<ThingTable, readonly string[]>> = { enemies: ["description"], damageTypes: ["description"], enemyTypes: ["description"], items: ["description"], stats: ["short", "description"], conditions: ["description"], npcs: ["description"], skills: ["description", "used"], spells: ["description", "used"] };

/** Tables whose texts can be a name alone, until something else is said. */
const NAME_ALONE: readonly ThingTable[] = ["enemies", "damageTypes", "enemyTypes"];

export function addThing(data: GameTables, texts: readonly TextRow[], { table, id, names, like, type = "weapon", area, room, shorts = {} }: NewThing): Edit[] {
  // One of each is special; a copy isn't.
  const first = idsOf(data.classes)[0];
  const plain = table === "spells" ? { ...(first !== undefined && { classes: { [first]: 1 } }), ...PLAIN.spells } : PLAIN[table === "items" ? type : table];
  const { boss: _, drops: __, ...numbers } = { ...(like === undefined ? plain : thingAt(data, table, like)) } as EnemyData;
  const row = table === "scenarios" ? { ...numbers, area } : table === "npcs" ? { ...numbers, room } : numbers;
  // What it says besides its name. An enemy or a type with nothing else is only its name.
  const others = TEXT_PARTS[table] ?? [];
  const lines = like === undefined ? [] : others.flatMap((part) => texts.filter(({ path }) => path.join("\n") === ["content", table, like, part].join("\n")).map(({ values }) => [part, values] as const));
  // A check has no name of its own in the texts: it is its id.
  const words = Object.entries(table === "checks" ? {} : names).flatMap(([lang, written]): Edit[] => {
    const name = written.trim();
    if (!name) return [];
    const said = [...lines.flatMap(([part, values]) => (values[lang] ? [[part, values[lang]]] : [])), ...(shorts[lang]?.trim() ? [["short", shorts[lang].trim()]] : [])];
    return [{ file: textsFile(lang), path: ["content", table, id], value: others.length > 0 && !(NAME_ALONE.includes(table) && said.length === 0) ? { name, ...Object.fromEntries(said) } : name, was: null }];
  });
  const weapon = (like === undefined ? undefined : inGame(data, "starterWeapons", like)) ?? itemsOf(data, "weapon")[0];
  const starter = table === "classes" && weapon !== undefined ? [gameEdit(data, ["starterWeapons", id], weapon)] : [];
  // The first race or gender is the one heroes have when they have none.
  const defaultKey = DEFAULT_KEYS[table];
  const byDefault = defaultKey !== undefined && inGame(data, defaultKey) === undefined ? [gameEdit(data, [defaultKey], id)] : [];
  return [dataEdit(data, table, [id], table === "conditions" && like === undefined ? (BUILT_IN_CONDITIONS[id] ?? row) : row), ...starter, ...byDefault, ...words, ...builtInsWith(data, table, id, names)];
}

/** The built-in conditions in the words of the studio, until the game says them its own way. */
export const BUILT_IN_WORDS: Readonly<Record<string, { name: string; description: string }>> = {
  prone: { name: "Prone", description: "On the ground: its attacks are worse; attacks against it are better up close, worse from afar. It stands up on its turn." },
  paralyzed: { name: "Paralyzed", description: "It loses its turns and fails STR and DEX saves; attacks against it are better, and hits up close are critical. A save at each of its turns frees it ({turns} turns at most)." },
  asleep: { name: "Asleep", description: "It loses its turns, and attacks against it are better. Being hurt wakes it; so does a save at each of its turns, or {turns} turns." },
};

/** The first condition of a game without a conditions table: the built-in ones it had go into the table too, with their numbers, so nothing that used them breaks. An empty table has none to keep. */
function builtInsWith(data: GameTables, table: ThingTable, id: string, names: Readonly<Record<string, string>>): Edit[] {
  if (table !== "conditions" || data.conditions !== undefined) return [];
  return Object.entries(BUILT_IN_CONDITIONS)
    .filter(([one]) => one !== id)
    .flatMap(([one, row]) => [
      dataEdit(data, "conditions", [one], row),
      ...Object.keys(names).map((lang): Edit => ({ file: textsFile(lang), path: ["content", "conditions", one], value: BUILT_IN_WORDS[one] ?? { name: one }, was: null })),
    ]);
}

// Taking them out

/** What needs it, so it can't go yet. */
export interface Blocker {
  why: "starts" | "default" | "carried" | "found" | "last" | "checks" | "scenarios" | "rooms" | "subraces" | "shoves" | "leaves";
  ids: readonly string[];
}

const rowsWith = (table: unknown, isIt: (row: Readonly<Record<string, unknown>>) => boolean): string[] => idsOf(table).filter((id) => isIt(tableOf(tableOf(table)[id])));

/** The classes that learn a skill or spell, each with the level it does, in the order written. */
export const learnersOf = (data: GameTables, table: "skills" | "spells", id: string): [string, number][] =>
  Object.entries(tableOf(tableOf(tableOf(data[table])[id]).classes)).flatMap(([cls, level]) => (typeof level === "number" ? [[cls, level] as [string, number]] : []));

/** The skills or spells a class learns, from its first level on. */
export function learnedBy(data: GameTables, table: "skills" | "spells", cls: string): string[] {
  const levelOf = (id: string) => learnersOf(data, table, id).find(([one]) => one === cls)?.[1];
  return idsOf(data[table]).filter((id) => levelOf(id) !== undefined).toSorted((a, b) => (levelOf(a) ?? 0) - (levelOf(b) ?? 0));
}

/** A class learns a skill or spell from this level on; 0 takes it out (no classes left: only enemies know it). */
export function setLearner(data: GameTables, table: "skills" | "spells", id: string, cls: string, level: number): Edit {
  const rows = learnersOf(data, table, id);
  const next = rows.some(([one]) => one === cls) ? rows.map(([one, at]): [string, number] => [one, one === cls ? level : at]) : [...rows, [cls, level] as [string, number]];
  const kept = next.filter(([, at]) => at > 0);
  return dataEdit(data, table, [id, "classes"], kept.length > 0 ? Object.fromEntries(kept) : null);
}

/** A class has magic if some spell is for it. */
export const hasSpells = (data: GameTables, id: string): boolean => learnedBy(data, "spells", id).length > 0;

export function blockersOf(data: GameTables, table: ThingTable, id: string): Blocker[] {
  const found: Record<ThingTable, () => Blocker[]> = {
    areas: () => [{ why: "scenarios", ids: scenariosIn(data, id) }],
    scenarios: () => [{ why: "rooms", ids: roomsIn(data, id) }],
    npcs: () => [],
    enemies: () => [],
    skills: () => [],
    spells: () => [],
    damageTypes: () => [],
    enemyTypes: () => [],
    conditions: () => [
      { why: "shoves", ids: skillsWith(data, id) },
      { why: "leaves", ids: spellsWith(data, id) },
    ],
    items: () => [
      { why: "starts", ids: keysWith(data, "starterWeapons", id) },
      { why: "carried", ids: inGame(data, "potionItem") === id ? [id] : [] },
      { why: "found", ids: rowsWith(data.features, ({ rewards }) => listOf(rewards).some((reward) => tableOf(reward).item === id)) },
    ],
    stats: () => [],
    checks: () => [],
    // The default one goes last, with the table: another one is the default while some are left.
    races: () => [
      { why: "default", ids: inGame(data, "defaultRace") === id && idsOf(data.races).length > 1 ? [id] : [] },
      { why: "subraces", ids: subracesIn(data, id) },
    ],
    genders: () => [{ why: "default", ids: inGame(data, "defaultGender") === id && idsOf(data.genders).length > 1 ? [id] : [] }],
    classes: () => [
      { why: "last", ids: idsOf(data.classes).length === 1 ? [id] : [] },
      { why: "checks", ids: rowsWith(data.checks, (check) => check.expert === id) },
    ],
  };
  return found[table]().filter(({ ids }) => ids.length > 0);
}

/** With everything that is only about it: its texts, its price, its place in the groups. */
export function removeThing(data: GameTables, texts: readonly TextRow[], langs: readonly string[], table: ThingTable, id: string): Edit[] {
  const about = (name: string, ids: readonly string[]) => ids.map((key) => gameEdit(data, [name, key], null));
  const own: Record<ThingTable, () => Edit[]> = {
    areas: () => [],
    scenarios: () => enemiesIn(data, id).flatMap((enemy) => setScenariosOf(data, enemy, scenariosOfEnemy(data, enemy).filter((one) => one !== id))),
    npcs: () => [],
    enemies: () => {
      const titles = keysWith(data, "titles", id);
      return [
        ...areasWith(data, id).flatMap((area) => leaveArea(data, id, area)),
        ...roomsWith(data, id).map((room) => dataEdit(data, "rooms", [room, "boss"], null)),
        ...callersOf(data, id).flatMap((skill) => setCalled(data, skill, calledBy(data, skill).filter((called) => called !== id))),
        ...spellCallersOf(data, id).flatMap((spell) => setSummon(data, spell, summonedBy(data, spell).filter((called) => called !== id))),
        ...about("titles", titles),
        ...titles.flatMap((title) => withoutWords(texts, langs, ["content", "titles", title])),
        ...about("renamedEnemies", keysWith(data, "renamedEnemies", id)),
        ...withoutForm(data, id),
      ];
    },
    skills: () => [...withoutSharing(data, id), ...enemiesWith(data, id).flatMap((enemy) => [
        ...setSkills(data, enemy, skillsOf(data, enemy).filter((skill) => skill !== id)),
        ...setMechanics(data, enemy, mechanicsOf(data, enemy).filter((m) => m.use !== id)),
      ])],
    items: () => [...about("shopItems", [id]), ...about("sellValues", [id]), ...droppersOf(data, id).flatMap((enemy) => setDrops(data, enemy, dropsOf(data, enemy).filter((drop) => drop.item !== id)))],
    spells: () => [...withoutSpellBonus(data, id), ...castersOf(data, id).flatMap((enemy) => [
        ...setSpells(data, enemy, spellsOf(data, enemy).filter((spell) => spell !== id)),
        ...setMechanics(data, enemy, mechanicsOf(data, enemy).filter((m) => m.cast !== id)),
      ])],
    races: () => (inGame(data, "defaultRace") === id ? [gameEdit(data, ["defaultRace"], null)] : []),
    // The names a language says another way for it, and the default when it was the last one.
    genders: () => [...withoutWords(texts, langs, ["content", "byGender", id]), ...(inGame(data, "defaultGender") === id ? [gameEdit(data, ["defaultGender"], null)] : [])],
    stats: () => withoutStat(data, id),
    checks: () => withoutCheck(data, id),
    damageTypes: () => withoutDamageType(data, id),
    enemyTypes: () => withoutEnemyType(data, id),
    conditions: () => withoutCondition(data, id),
    classes: () => [
      ...about("starterWeapons", [id]),
      // Its weapons are then for everyone.
      ...rowsWith(data.items, (item) => item.class === id).map((item) => dataEdit(data, "items", [item, "class"], null)),
      // Its skills and spells stay for the other classes and the enemies.
      ...(["skills", "spells"] as const).flatMap((moves) => learnedBy(data, moves, id).map((move) => setLearner(data, moves, move, id, 0))),
    ],
  };
  // The names a language says another way for each gender.
  const genders = [...new Set(texts.filter(({ path }) => path[1] === "byGender" && path[3] === table && path[4] === id).map(({ path }) => path[2] ?? ""))];
  const byGender = genders.flatMap((gender) => withoutWords(texts, langs, ["content", "byGender", gender, table, id]));
  return [...own[table](), ...withoutWords(texts, langs, ["content", table, id]), ...byGender, dataEdit(data, table, [id], null)].filter(changesSomething);
}

/** The XP a monster of each challenge rating gives, as in D&D 5e: the rating is the highest whose XP its reward reaches. */
const XP_BY_CR: readonly (readonly [string, number])[] = [
  ["0", 0],
  ["1/8", 25],
  ["1/4", 50],
  ["1/2", 100],
  ...[200, 450, 700, 1100, 1800, 2300, 2900, 3900, 5000, 5900, 7200, 8400, 10000, 11500, 13000, 15000, 18000, 20000, 22000, 25000, 33000, 41000, 50000, 62000, 75000, 90000, 105000, 120000, 135000, 155000].map((xp, at) => [String(at + 1), xp] as const),
];

/** Its challenge rating, from the XP it gives; none when it gives none. */
export function challengeOf(xp: unknown): string | undefined {
  if (typeof xp !== "number" || !Number.isFinite(xp)) return undefined;
  return XP_BY_CR.findLast(([, least]) => xp >= least)?.[0] ?? "0";
}

/** The checks a class or a race is good at: check id → level (anything else is left out). */
export const checkLevelsOf = (data: GameTables, table: "classes" | "races", id: string): Record<string, CheckLevel> =>
  Object.fromEntries(Object.entries(tableOf(thingAt(data, table, id).checks)).flatMap(([check, level]) => (level === "proficient" || level === "expert" ? [[check, level]] : [])));

/** Sets how good a class or a race is at a check; none takes it out, and the last one out takes the table. */
export function setCheckLevel(data: GameTables, table: "classes" | "races", id: string, check: string, level: CheckLevel | "none"): Edit {
  const { [check]: _old, ...others } = checkLevelsOf(data, table, id);
  const next = level === "none" ? others : { ...others, [check]: level };
  return dataEdit(data, table, [id, "checks"], Object.keys(next).length > 0 ? next : null);
}

/** What new heroes of a class or a race carry: item id → how many. */
export const startingItemsOf = (data: GameTables, table: "classes" | "races", id: string): [string, number][] =>
  Object.entries(tableOf(thingAt(data, table, id).startingItems)).flatMap(([item, count]) => (typeof count === "number" ? [[item, count]] : []));

/** Sets how many of an item new heroes of a class or a race carry: 0 takes it out, and the last one out takes the table. */
export function setStartingItem(data: GameTables, table: "classes" | "races", id: string, item: string, count: number): Edit {
  const next = Object.fromEntries([...startingItemsOf(data, table, id).filter(([one]) => one !== item), ...(count > 0 ? [[item, count] as const] : [])]);
  return dataEdit(data, table, [id, "startingItems"], Object.keys(next).length > 0 ? next : null);
}
