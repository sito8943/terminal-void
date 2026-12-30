// The effects ("blocks") of skills and spells: what a new one starts with, how a field of one changes, and what deleting something takes out of them.
import { EFFECTS, type EffectKind, type EffectMoment, type EffectRule } from "@terminal-void/engine";
import { dataEdit, idsOf, tableOf, textsOf, valueAt } from "./data";
import type { BlockData, ByLevel, DamagePartData, Edit, GameTables, MoveTable, SendsBackData, SkillData, UsesData } from "./types";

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
const HALF = 0.5;
const TABLES: readonly MoveTable[] = ["skills", "spells"];

/** The stat a new save starts with. */
const firstSave = (stats: readonly string[]): string => (stats.includes("con") ? "con" : (stats[0] ?? "con"));

const ONE_OF = { skills: "skill", spells: "spell" } as const;

/** What each moment of its kind allows; nothing for a kind the engine doesn't know: a mistake in the file. */
const rulesOf = ({ do: kind = "" }: BlockData): Readonly<Partial<Record<string, EffectRule>>> => (kind in EFFECTS ? EFFECTS[kind as EffectKind] : {});
/** The moments an effect of this kind can happen at in this table; the first one is the usual, and isn't written. */
const momentsIn = (kind: EffectKind, table: MoveTable): EffectMoment[] =>
  (Object.entries(EFFECTS[kind]) as [EffectMoment, EffectRule][]).filter(([, { only }]) => only === undefined || only === ONE_OF[table]).map(([moment]) => moment);

/** When it happens: what it says, or the usual one of its kind. One the engine doesn't know shows with the used ones, to be taken out. */
export function momentOf(block: BlockData): EffectMoment {
  const moments = Object.keys(rulesOf(block)) as EffectMoment[];
  return moments.find((one) => one === block.when) ?? moments[0] ?? "use";
}
export const ruleOf = (block: BlockData): EffectRule | undefined => rulesOf(block)[momentOf(block)];
/** Its kind and its moment, as the engine tells effects apart: "damage.hit". */
export const kindOf = (block: BlockData): string => `${block.do ?? ""}.${momentOf(block)}`;

/** It happens because the damage of the same skill or spell lands. */
const isLanding = (kind: string, moment: EffectMoment): boolean => moment === "hit" && ["heal", "condition", "runAway"].includes(kind);

/** When each kind starts to work by itself in this table; the kinds that never do are out. `isReaction`: against a hit, if it can. */
export function passiveKinds(table: MoveTable, isReaction = false): [EffectKind, EffectMoment][] {
  return (Object.keys(EFFECTS) as EffectKind[]).flatMap((kind): [EffectKind, EffectMoment][] => {
    const moments = momentsIn(kind, table).filter((moment) => moment !== "use" && moment !== "turnEnd" && !isLanding(kind, moment));
    const first = isReaction && moments.includes("hurt") ? "hurt" : moments[0];
    return first === undefined ? [] : [[kind, first]];
  });
}
/** The kinds that happen when the skill or the spell is used. */
export const usedKinds = (table: MoveTable): EffectKind[] => (Object.keys(EFFECTS) as EffectKind[]).filter((kind) => momentsIn(kind, table).includes("use"));

/** The moments an effect can move to: on a hit when some damage can land, at the end of a turn when the spell is kept up, and when used if somebody uses it. */
export function momentsFor(block: BlockData, blocks: readonly BlockData[], table: MoveTable, { isUsed, isKept }: { isUsed: boolean; isKept: boolean }): EffectMoment[] {
  const { do: kind = "" } = block;
  if (!(kind in EFFECTS)) return [];
  const fits = (moment: EffectMoment): boolean => {
    if (moment === "use") return isUsed;
    if (moment === "turnEnd") return isKept;
    return !isLanding(kind, moment) || blocks.some((other) => kindOf(other) === "damage.use");
  };
  return momentsIn(kind as EffectKind, table).filter((moment) => moment === momentOf(block) || fits(moment));
}

/** Effects that do one thing or another at a moment: the field of each, the first one for a new effect. */
export const DOES = {
  "lessDamage.hurt": ["dice", "takes"],
  "roll.use": ["dice", "gives"],
  "roll.always": ["critFrom", "atLeast", "gives"],
  "roll.hurt": ["dice", "gives"],
  "moreActions.use": ["count", "spell"],
} as const satisfies Record<string, readonly (keyof BlockData)[]>;
type Does = keyof BlockData;

const doesIn = (block: BlockData): readonly Does[] => (DOES as Readonly<Record<string, readonly Does[]>>)[kindOf(block)] ?? [];
/** Which of them this one does; one that says none does the first. */
export const doesOf = (block: BlockData): Does | undefined => doesIn(block).find((field) => block[field] !== undefined) ?? doesIn(block)[0];

/** What each of them starts with. */
const FIRST_DOES: Readonly<Record<string, BlockData>> = {
  "lessDamage.hurt.dice": { dice: "1d10" },
  "lessDamage.hurt.takes": { takes: HALF },
  "roll.use.dice": { dice: "1d6" },
  "roll.use.gives": { gives: "advantage" },
  "roll.always.critFrom": { critFrom: 19 },
  "roll.always.atLeast": { atLeast: 10 },
  "roll.always.gives": { gives: "advantage", if: "pack" },
  "roll.hurt.dice": { dice: "1d6" },
  "roll.hurt.gives": { gives: "disadvantage" },
  "moreActions.use.count": { count: 1 },
  "moreActions.use.spell": { spell: "bonus" },
};
/** Another of the things its kind does, from the start: what the first one needed says nothing here. */
export const withDoes = ({ do: kind, when, types }: BlockData, does: string): BlockData => {
  const plain: BlockData = { do: kind, ...(when !== undefined && { when }), ...(types && { types }) };
  return { ...plain, ...FIRST_DOES[`${kindOf(plain)}.${does}`] };
};

/** What a new effect starts with, by kind and moment (the usual one if it isn't said), so it works at once. */
export function firstBlock(kind: EffectKind, { checks, stats, conditions, enemies }: BlockChoices, table: MoveTable = "skills", moment?: EffectMoment): BlockData {
  const usual = Object.keys(EFFECTS[kind])[0];
  const block: BlockData = { do: kind, ...(moment !== undefined && moment !== usual && { when: moment }) };
  const own = ["dex", "wis"].filter((one) => stats.includes(one));
  const save = { save: firstSave(stats), ...(table === "skills" && { dcStat: stats.includes("wis") ? "wis" : (stats[0] ?? "str") }) };
  const condition = conditions[0] ?? "prone";
  const first: Record<string, BlockData> = {
    "heal.use": { ...(table === "spells" && { to: "ally" }), dice: FIRST_DICE },
    "heal.hit": { share: HALF },
    "heal.kill": { perLevel: 1 },
    "damage.use": { dice: FIRST_DICE, ...(table === "spells" ? { roll: "attack" } : save) },
    "damage.turnEnd": { dice: FIRST_DICE, ...save },
    "damage.hit": { dice: "1d6" },
    "damage.miss": { stat: stats[0] ?? "str" },
    "condition.use": { condition, ...save },
    "condition.hit": { condition },
    "runAway.use": save,
    "mark.use": { dice: "1d6" },
    "hide.use": { check: checks[0] ?? "sneak" },
    "armor.always": { base: 10, stats: own.length > 0 ? own : stats.slice(0, 2) },
    "armor.hurt": { ac: 5 },
    "moreAttacks.use": { count: 1 },
    "moreAttacks.always": { perAction: 2 },
    "shapeshift.use": { forms: enemies[0] === undefined ? {} : { "1": enemies[0] } },
    "summon.use": { enemies: [] },
  };
  const does = doesOf(block);
  return does === undefined ? { ...block, ...first[kindOf(block)] } : withDoes(block, does);
}

/** What a skill or a spell needs for this effect to happen: a mark of a spell lasts while it is kept up, and what comes against a hit takes the reaction. */
export function neededBy(data: GameTables, table: MoveTable, id: string, block: BlockData): Edit[] {
  const isAgainstHit = ["armor.hurt", "lessDamage.hurt"].includes(kindOf(block)) || (kindOf(block) === "roll.hurt" && block.dice !== undefined);
  if (table === "skills") return isAgainstHit && valueAt(data.skills, [id, "cost"]) === "passive" ? [dataEdit(data, table, [id, "cost"], "reaction")] : [];
  const field = block.do === "mark" ? "concentration" : isAgainstHit ? "reaction" : undefined;
  return field === undefined || valueAt(data[table], [id, field]) === true ? [] : [dataEdit(data, table, [id, field], true)];
}

const without = (block: BlockData, fields: readonly (keyof BlockData)[]): BlockData => fields.reduce<BlockData>((left, field) => withField(left, field, null), block);

/** What makes an effect do something: one of them is enough. */
const AMOUNT = ["dice", "perLevel", "stat"] as const;
const hasAmount = (block: BlockData): boolean => AMOUNT.some((field) => block[field] !== undefined);

/** What an effect keeps at another moment; the rest is only for the one it was at. */
const KEPT: Readonly<Record<string, readonly (keyof BlockData)[]>> = {
  "damage.use": [...AMOUNT, "byLevel", "damageType"],
  "damage.hit": [...AMOUNT, "byLevel", "damageType"],
  "damage.miss": [...AMOUNT, "byLevel"],
  "heal.use": [...AMOUNT, "upTo", "temporary"],
  "heal.kill": [...AMOUNT, "upTo", "temporary"],
  "condition.use": ["condition", "becomes", "save", "dcStat"],
  "condition.hit": ["condition", "becomes", "save", "dcStat"],
};

/** An effect at another of its moments, with what still counts there. */
export function withMoment(block: BlockData, moment: EffectMoment, choices: BlockChoices, table: MoveTable): BlockData {
  const { do: kind = "" } = block;
  if (moment === momentOf(block) || !(kind in EFFECTS)) return block;
  // Damage that comes back at the end of each turn is the same as the one it does when used.
  const isRepeat = [moment, momentOf(block)].every((one) => one === "use" || one === "turnEnd");
  if (isRepeat) return withField(block, "when", moment === "use" ? null : moment);
  const first = firstBlock(kind as EffectKind, choices, table, moment);
  const stays = KEPT[kindOf(block)] === undefined ? [] : (KEPT[kindOf(first)] ?? []);
  const kept = Object.fromEntries(stays.flatMap((field) => (block[field] === undefined ? [] : [[field, block[field]]]))) as BlockData;
  // A condition with no save goes on having none.
  const fresh = without(first, [...(hasAmount(kept) ? AMOUNT : []), ...(kind === "condition" ? (["save", "dcStat"] as const) : [])]);
  return { ...fresh, ...kept };
}

/** Somebody else gets it: nobody resists what they give themselves, how many it reaches only counts for all the enemies, and nobody rolls to attack themselves. */
export function withTarget(block: BlockData, to: string): BlockData {
  const next = { ...block, to };
  return without(next, [...(to === "enemies" ? [] : (["maxTargets"] as const)), ...(to === "self" ? (["save", "dcStat", "becomes"] as const) : []), ...(to === "all" ? (["roll"] as const) : [])]);
}

/** Damage on the hits of one spell is part of what that spell rolls; none: on the weapon's. */
export function withHitSpell(block: BlockData, spell: string, stats: readonly string[]): BlockData {
  if (spell === "") return { do: "damage", when: "hit", dice: "1d6" };
  const { stat = stats[0] ?? "str", perLevel } = block;
  return { do: "damage", when: "hit", spell, stat, ...(perLevel !== undefined && { perLevel }) };
}

/** The dice, with the ones that take their place at higher levels: without the first, none. */
export const withDice = (block: BlockData, dice: string | null): BlockData => (dice ? { ...block, dice } : without(block, ["dice", "byLevel"]));

/** The saves to choose from; one is written alone, and none is always. */
export const withSaves = (block: BlockData, saves: readonly string[]): BlockData =>
  saves.length === 0 ? without(block, ["save", "dcStat", "becomes"]) : { ...block, save: saves.length === 1 ? saves[0] : saves };

/** How damage reaches an enemy: it rolls to attack, the enemy saves, or it always lands. */
export type Landing = "attack" | "save" | "always";
export const landingOf = ({ roll, save }: BlockData): Landing => (save !== undefined ? "save" : roll === "attack" ? "attack" : "always");
/** What only goes with the other ways is taken out. */
export function withLanding(block: BlockData, landing: Landing, stats: readonly string[]): BlockData {
  const plain = without(block, ["roll", "save", "dcStat", "onSave"]);
  if (landing === "save") return { ...without(plain, ["hits"]), save: firstSave(stats) };
  return landing === "attack" ? { ...plain, roll: "attack" } : plain;
}

/** Without concentration nothing lasts: neither the marks, nor what hurts at the end of each turn. */
export function endKeepingUp(data: GameTables, spell: string): Edit[] {
  const { repeats, effects = [] }: { repeats?: boolean; effects?: readonly BlockData[] } = tableOf(tableOf(data.spells)[spell]);
  const left = effects.filter((block) => block.do !== "mark" && block.when !== "turnEnd");
  return [
    dataEdit(data, "spells", [spell, "concentration"], null),
    ...(repeats === undefined ? [] : [dataEdit(data, "spells", [spell, "repeats"], null)]),
    ...(left.length === effects.length ? [] : [dataEdit(data, "spells", [spell, "effects"], left.length > 0 ? left : null)]),
  ];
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

/** The effects of skills and spells changed one by one; one that gives nothing goes. Only the rows that change. */
function blockEdits(data: GameTables, change: (block: BlockData, table: MoveTable) => BlockData | null): Edit[] {
  return TABLES.flatMap((table) =>
    idsOf(data[table]).flatMap((id) => {
      const { effects = [] }: SkillData = tableOf(tableOf(data[table])[id]);
      const next = effects.map((block) => change(block, table));
      if (next.every((block, i) => block === effects[i])) return [];
      const left = next.filter((block) => block !== null);
      return [dataEdit(data, table, [id, "effects"], left.length > 0 ? left : null)];
    }),
  );
}

/** The extra damage of an effect, changed; gone when none is left. */
function withParts(block: BlockData, change: (parts: readonly DamagePartData[]) => readonly DamagePartData[]): BlockData {
  if (block.extraDamage === undefined) return block;
  const parts = change(block.extraDamage);
  const isSame = parts.length === block.extraDamage.length && parts.every((part, i) => part === block.extraDamage?.[i]);
  return isSame ? block : withField(block, "extraDamage", parts.length > 0 ? parts : null);
}

/** Without a damage type. An effect that only worked against it goes: with no types left it would work against all. */
export const withoutTypeInBlocks = (data: GameTables, type: string): Edit[] =>
  blockEdits(data, (whole) => {
    const block = withParts(whole, (parts) => parts.filter((part) => part.damageType !== type));
    const { damageType, types, ...rest } = block;
    if (damageType !== type && !types?.includes(type)) return block;
    const left = types?.filter((one) => one !== type);
    if (left?.length === 0) return null;
    return { ...rest, ...(damageType !== undefined && damageType !== type && { damageType }), ...(left && { types: left }) };
  });

/** Extra damage without a type of enemy; a part that was only against it goes: with no types left it would come against all. */
export function partsWithoutFoe(parts: readonly DamagePartData[], foe: string): DamagePartData[] {
  return parts.flatMap((part) => {
    const left = part.against?.filter((one) => one !== foe);
    if (left?.length === part.against?.length) return [part];
    return left && left.length > 0 ? [{ ...part, against: left }] : [];
  });
}

export const withoutFoeInBlocks = (data: GameTables, foe: string): Edit[] => blockEdits(data, (block) => withParts(block, (parts) => partsWithoutFoe(parts, foe)));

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

/** What was part of the damage of a deleted spell goes with it, and no shield stops it any more. */
export const withoutSpellInBlocks = (data: GameTables, spell: string): Edit[] =>
  blockEdits(data, (block) => {
    if (block.do === "damage" && block.spell === spell) return null;
    if (!block.stops?.includes(spell)) return block;
    const left = block.stops.filter((one) => one !== spell);
    return withField(block, "stops", left.length > 0 ? left : null);
  });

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
  const blocks = blockEdits(data, (whole, table) => {
    const block = sentBackWithout(whole, stat);
    // The save of a spell stays, and the checker says it is gone: the maker picks another.
    if (table === "spells") return [block.stat, block.dcStat].includes(stat) ? withField(withField(block, "stat", block.stat === stat ? null : block.stat), "dcStat", block.dcStat === stat ? null : block.dcStat) : block;
    // Without its save, or what it is against, it does nothing to anybody.
    const saves = [block.save ?? []].flat();
    const left = saves.filter((one) => one !== stat);
    if (block.dcStat === stat || (saves.length > 0 && left.length === 0)) return null;
    const plain = left.length === saves.length ? block : withSaves(block, left);
    if (plain.stats?.includes(stat)) return withField(plain, "stats", textsOf(plain.stats).filter((one) => one !== stat));
    if (plain.stat !== stat) return plain;
    const rest = withField(plain, "stat", null);
    return hasAmount(rest) ? rest : null;
  });
  const conditions = idsOf(data.conditions)
    .filter((id) => valueAt(data.conditions, [id, "attackStat"]) === stat)
    .map((id) => dataEdit(data, "conditions", [id, "attackStat"], null));
  const rule = valueAt(data.rules, ["concentration", "save"]) === stat ? [dataEdit(data, "rules", ["concentration"], null)] : [];
  return [...uses, ...blocks, ...conditions, ...rule];
}
