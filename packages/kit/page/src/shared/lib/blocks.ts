// The blocks of skills: what a new one starts with, how a field of one changes, and what deleting something takes out of them.
import { dataEdit, idsOf, tableOf, textsOf, valueAt } from "./data";
import type { BlockData, ByLevel, Edit, GameTables, SendsBackData, SkillData, UsesData } from "./types";

/** What a new block can name: the game's own, the first of each one. */
export interface BlockChoices {
  checks: readonly string[];
  stats: readonly string[];
  conditions: readonly string[];
  spells: readonly string[];
  enemies: readonly string[];
}

/** A new pool of HP: 5 for each level (D&D's Lay on Hands). */
const FIRST_POOL: UsesData = { perLevel: 5 };
const FIRST_DICE = "1d8";

/** What a new block of each kind starts with, so it works at once. */
export function firstBlock(kind: string, { checks, stats, conditions, spells, enemies }: BlockChoices): BlockData {
  const stat = stats[0] ?? "str";
  const unarmored = ["dex", "wis"].filter((one) => stats.includes(one));
  const first: Record<string, BlockData> = {
    heal: { dice: FIRST_DICE },
    damage: { dice: FIRST_DICE, save: stats.includes("con") ? "con" : stat, dcStat: stats.includes("wis") ? "wis" : stat },
    extraActions: { count: 1 },
    moreAttacks: { count: 1 },
    conceal: { check: checks[0] ?? "sneak" },
    gainCondition: { condition: conditions[0] ?? "prone" },
    shove: { condition: conditions[0] ?? "prone", stat, saves: stats.slice(0, 2) },
    critFrom: { roll: 19 },
    attacks: { count: 2 },
    extraDamage: { dice: "1d6", when: "advantage" },
    missDamage: { stat },
    healOnKill: { hp: 3, perLevel: 1 },
    minimumRoll: { roll: 10 },
    softenHit: { takes: 0.5 },
    cutRoll: { dice: "1d6" },
    inspire: { dice: "1d6" },
    shapeshift: { forms: enemies[0] === undefined ? {} : { "1": enemies[0] } },
    spellBonus: { spell: spells[0] ?? "", stat },
    unarmored: { base: 10, stats: unarmored.length > 0 ? unarmored : stats.slice(0, 2) },
    reduceHit: { dice: "1d10" },
    summon: { enemies: [] },
  };
  return { do: kind, ...first[kind] };
}

/** What a new hit sent back does (D&D's Deflect Attacks). */
export function firstSendsBack(stats: readonly string[]): SendsBackData {
  const oneOf = (stat: string) => (stats.includes(stat) ? stat : (stats[0] ?? stat));
  return { dice: "2d6", stat: oneOf("dex"), save: oneOf("dex"), dcStat: oneOf("wis") };
}

/** A field left empty (or off) is taken out. */
export function withField<T extends object>(block: T, key: string, value: unknown): T {
  const { [key]: _, ...rest } = block as Record<string, unknown>;
  return (value === null || value === undefined || value === "" || value === false ? rest : { ...rest, [key]: value }) as T;
}

/** Unarmed dice, with what only goes with them. */
export function withOwnDamage(block: BlockData, damage: string | null): BlockData {
  if (damage) return { ...block, damage };
  const { damage: _, byLevel: __, damageType: ___, ...rest } = block;
  return rest;
}

/** With a pool, the dice and what goes on them say nothing; without one, a heal with nothing gets dice again. */
export function withPool(block: BlockData, points: boolean): BlockData {
  const { dice, perLevel, stat, points: _, ...rest } = block;
  return points ? { ...rest, points } : { ...rest, dice: dice ?? FIRST_DICE, ...(perLevel !== undefined && { perLevel }), ...(stat !== undefined && { stat }) };
}

/** Saves a heal turned into a pool or back; a pool needs uses, so a skill without them gets some. */
export function setPool(data: GameTables, skill: string, index: number, points: boolean): Edit[] {
  const row = tableOf(tableOf(data.skills)[skill]) as SkillData;
  const effects = (row.effects ?? []).map((block, i) => (i === index ? withPool(block, points) : block));
  const uses = points && row.uses === undefined && row.sharesUses === undefined ? [dataEdit(data, "skills", [skill, "uses"], FIRST_POOL)] : [];
  return [dataEdit(data, "skills", [skill, "effects"], effects), ...uses];
}

// Uses

/** Growing uses with one field changed; with nothing left, none. */
export function withUse(uses: UsesData | undefined, key: "perLevel" | "stat", value: number | string | null): UsesData | null {
  const next = withField(typeof uses === "object" ? uses : {}, key, value);
  return Object.keys(next).length > 0 ? next : null;
}

const skillAt = (data: GameTables, id: string): SkillData => tableOf(tableOf(data.skills)[id]);

/** The skills whose uses this one can spend: those that have their own. */
export const poolsFor = (data: GameTables, skill: string): string[] => idsOf(data.skills).filter((id) => id !== skill && skillAt(data, id).uses !== undefined && skillAt(data, id).sharesUses === undefined);

/** Spends another's uses (its own ones go), or its own again. */
export function setSharedUses(data: GameTables, skill: string, other: string | null): Edit[] {
  const own = other !== null && skillAt(data, skill).uses !== undefined ? [dataEdit(data, "skills", [skill, "uses"], null)] : [];
  const spends = other === null && skillAt(data, skill).spends !== undefined ? [dataEdit(data, "skills", [skill, "spends"], null)] : [];
  return [dataEdit(data, "skills", [skill, "sharesUses"], other), ...own, ...spends];
}

// By level

/** The rows of a table by level, lowest first. */
export const levelRows = (table: ByLevel | undefined): [number, string][] =>
  Object.entries(table ?? {})
    .map(([level, value]): [number, string] => [Number(level), value])
    .toSorted(([a], [b]) => a - b);

/** And back; none: nothing. */
export const fromLevelRows = (rows: readonly (readonly [number, string])[]): ByLevel | null => (rows.length > 0 ? Object.fromEntries(rows.map(([level, value]) => [String(level), value])) : null);

// Taking things out

/** The skills' blocks changed one by one; a block that gives nothing goes. Only the skills that change. */
function blockEdits(data: GameTables, change: (block: BlockData) => BlockData | null): Edit[] {
  return idsOf(data.skills).flatMap((id) => {
    const effects = skillAt(data, id).effects ?? [];
    const next = effects.map(change);
    if (next.every((block, i) => block === effects[i])) return [];
    const left = next.filter((block) => block !== null);
    return [dataEdit(data, "skills", [id, "effects"], left.length > 0 ? left : null)];
  });
}

/** Without a damage type. A block that only worked against it goes: with no types left it would work against all. */
export function blocksWithoutType(blocks: readonly BlockData[], type: string): BlockData[] {
  return blocks.flatMap((block) => {
    const { damageType, types, ...rest } = block;
    if (damageType !== type && !types?.includes(type)) return [block];
    const left = types?.filter((one) => one !== type);
    if (left?.length === 0) return [];
    return [{ ...rest, ...(damageType !== undefined && damageType !== type && { damageType }), ...(left && { types: left }) }];
  });
}

/** The skills that spent a deleted one's uses have none of their own, and the hits it paid to send back stay where they are (free, they would always go). */
export const withoutSharing = (data: GameTables, skill: string): Edit[] => [
  ...idsOf(data.skills)
    .filter((id) => skillAt(data, id).sharesUses === skill)
    .flatMap((id) => setSharedUses(data, id, null)),
  ...blockEdits(data, (block) => (block.sendsBack?.spends === skill ? withField(block, "sendsBack", null) : block)),
];

/** A hit sent back without a deleted stat: it needs the ones of its save. */
function sentBackWithout(block: BlockData, stat: string): BlockData {
  const { sendsBack } = block;
  if (!sendsBack || ![sendsBack.stat, sendsBack.save, sendsBack.dcStat].includes(stat)) return block;
  return withField(block, "sendsBack", sendsBack.save === stat || sendsBack.dcStat === stat ? null : withField(sendsBack, "stat", null));
}

export const withoutSpellBonus = (data: GameTables, spell: string): Edit[] => blockEdits(data, (block) => (block.do === "spellBonus" && block.spell === spell ? null : block));

/** A deleted enemy stops being a form. */
export const withoutForm = (data: GameTables, enemy: string): Edit[] =>
  blockEdits(data, (block) => {
    if (!Object.values(block.forms ?? {}).includes(enemy)) return block;
    const forms = fromLevelRows(levelRows(block.forms).filter(([, one]) => one !== enemy));
    return forms === null ? null : { ...block, forms };
  });

/** A deleted stat, out of the growing uses, the blocks, the conditions and the concentration rule. */
export function withoutStatInRules(data: GameTables, stat: string): Edit[] {
  const uses = idsOf(data.skills).flatMap((id) => {
    const own = skillAt(data, id).uses;
    if (typeof own !== "object" || own.stat !== stat) return [];
    // Without anything to grow by, one use: no uses would be no limit.
    return [dataEdit(data, "skills", [id, "uses"], withUse(own, "stat", null) ?? 1)];
  });
  const blocks = blockEdits(data, (whole) => {
    const block = sentBackWithout(whole, stat);
    // Without its save, or what it is against, it hurts nobody.
    if (block.do === "damage" && (block.save === stat || block.dcStat === stat)) return null;
    if (block.stats?.includes(stat)) return withField(block, "stats", textsOf(block.stats).filter((one) => one !== stat));
    if (block.stat !== stat) return block;
    if (block.do === "spellBonus") return null;
    return block.do === "heal" || block.do === "healOnKill" || block.do === "reduceHit" || block.do === "damage" ? withField(block, "stat", null) : block;
  });
  const conditions = idsOf(data.conditions)
    .filter((id) => valueAt(data.conditions, [id, "attackStat"]) === stat)
    .map((id) => dataEdit(data, "conditions", [id, "attackStat"], null));
  const rule = valueAt(data.rules, ["concentration", "save"]) === stat ? [dataEdit(data, "rules", ["concentration"], null)] : [];
  return [...uses, ...blocks, ...conditions, ...rule];
}
