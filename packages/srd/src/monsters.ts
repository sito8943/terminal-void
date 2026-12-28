// A monster of the SRD as an enemy of this engine: its numbers as the SRD has them, and what the engine can't do left out, and said.
import { creatureTypeOf, diceOf, idOf } from "./basics";
import { CONDITION_IDS } from "./conditions";
import type { Action, Monster } from "./source";
import type { Entry, Need } from "./types";

/** The SRD's damage types. */
export const DAMAGE_TYPES = ["acid", "bludgeoning", "cold", "fire", "force", "lightning", "necrotic", "piercing", "poison", "psychic", "radiant", "slashing", "thunder"];
const STATS = ["str", "dex", "con", "int", "wis", "cha"] as const;
const SCORES = ["strength", "dexterity", "constitution", "intelligence", "wisdom", "charisma"] as const;
const NUMBERS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8 };
/** Abilities the engine does as one of the pack's skills. */
const SKILLS: Record<string, string> = { "Pack Tactics": "pack_tactics" };

const modifier = (score: number) => Math.floor((score - 10) / 2);

/** How many attacks a Multiattack makes, from its words ("three Rend attacks", "one Bite attack and two Claw attacks"). */
export function attacksIn(multiattack: Action | undefined): number {
  if (!multiattack) return 1;
  // Only what it makes: "It can replace one attack with…" comes after.
  const makes = multiattack.desc.split(/(?<=\.)\s/)[0] ?? "";
  const said = [...makes.matchAll(/\b(one|two|three|four|five|six|seven|eight)\b[^.,]*?\battacks?\b/gi)].map(([, word]) => NUMBERS[word?.toLowerCase() ?? ""] ?? 0);
  const total = said.reduce((sum, count) => sum + count, 0);
  if (total > 0) return total;
  const counted = (multiattack.actions ?? []).reduce((sum, { count }) => sum + (Number(count) || 0), 0);
  return Math.max(1, counted);
}

/** The attack of an action that rolls to hit, or nothing. */
function attackOf(action: Action, monster: Monster, cut: string[]) {
  // A flat hit ("Hit: 1 Piercing damage") has no dice: one that always rolls the same.
  const flat = /Hit: (\d+) (\w+) damage/i.exec(action.desc);
  const damage = action.damage ?? (flat ? [{ damage_dice: flat[1] ?? "1", damage_type: { index: (flat[2] ?? "").toLowerCase() } }] : []);
  const [first, ...more] = damage;
  if (action.attack_bonus === undefined || !first?.damage_type) return undefined;
  const name = idOf(action.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""));
  // "plus 2d6 Fire damage" of another type comes as extra damage; the rest (two hands, other forms) is said.
  const isPlus = (type?: { index: string }) => type !== undefined && type.index !== first.damage_type?.index && new RegExp(`plus [^.]*${type.index} damage`, "i").test(action.desc);
  const extraDamage = more.flatMap(({ damage_dice, damage_type }) => (isPlus(damage_type) && damage_type ? [{ damage: diceOf(damage_dice), damageType: idOf(damage_type.index) }] : []));
  const left = more.filter(({ damage_type }) => !isPlus(damage_type));
  if (left.length > 0) cut.push(`${action.name}: the extra ${left.map(({ damage_dice, damage_type }) => `${damage_dice}${damage_type ? ` ${damage_type.index}` : ""}`).join(", ")}`);
  // The first condition it leaves that the engine can do; others are said.
  const named = [...action.desc.matchAll(/has the (\w+) condition/gi)].map(([, word]) => word?.toLowerCase() ?? "");
  const condition = named.find((one) => CONDITION_IDS.includes(one));
  for (const other of named.filter((one) => one !== condition)) cut.push(`${action.name}: the ${other} condition`);
  const dc = Number(/DC (\d+)/.exec(action.desc)?.[1]) || 8 + monster.proficiency_bonus + Math.max(modifier(monster.strength), modifier(monster.dexterity));
  // Knocked down or held: Strength; the rest, Constitution, unless the text says.
  const save = /(Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma) Saving Throw/i.exec(action.desc)?.[1]?.slice(0, 3).toLowerCase() ?? (condition === "prone" || condition === "grappled" || condition === "restrained" ? "str" : "con");
  return {
    name,
    label: action.name,
    damageType: idOf(first.damage_type.index),
    attack: {
      bonus: action.attack_bonus,
      damage: diceOf(first.damage_dice),
      damageType: idOf(first.damage_type.index),
      ...(extraDamage.length > 0 ? { extraDamage } : {}),
      name,
      ...(/^Ranged Attack Roll/i.test(action.desc) ? { ranged: true } : {}),
      ...(condition ? { onHit: { condition, save, dc } } : {}),
    },
  };
}

/** 1/8, 1/4 and 1/2 as the SRD writes them. */
export const crText = (cr: number): string => (cr > 0 && cr < 1 ? `1/${Math.round(1 / cr)}` : String(cr));

/** Gold is the game's own: a small share of the XP. */
const goldOf = (xp: number) => Math.max(1, Math.round(xp / 15));

/** The enemy of a monster; none when it has no attack this engine can roll. */
/** Natural attacks say what the body does, by the last word of their name. */
const VERBS: Readonly<Record<string, string>> = {
  bite: "bites", bites: "bites", rend: "rends", claw: "claws", claws: "claws", slam: "slams", gore: "gores", scratch: "scratches", ram: "rams",
  sting: "stings", crush: "crushes", grab: "grabs", rake: "rakes", smother: "smothers", slash: "slashes", hooves: "tramples", talons: "rakes",
  beak: "pecks", tusk: "gores", fist: "punches", tentacle: "lashes", tentacles: "lashes", tail: "lashes", pseudopod: "lashes", pincer: "pinches",
};
/** Weapons, by what they do. */
const WEAPON_VERBS: Readonly<Record<string, string>> = { slashing: "slashes", piercing: "stabs", bludgeoning: "strikes" };

/** The line a hit of this attack says, with blanks for who and how much: "{enemy} bites {target}: {damage} damage." */
export function hitLineOf(label: string, damageType: string, ranged: boolean): string {
  const verb = VERBS[label.split(" ").at(-1)?.toLowerCase() ?? ""];
  if (verb) return `{enemy} ${verb} {target}: {damage} damage.`;
  if (ranged) return `{enemy} shoots {target} with its ${label}: {damage} damage.`;
  const weapon = WEAPON_VERBS[damageType];
  return weapon ? `{enemy} ${weapon} {target} with its ${label}: {damage} damage.` : `{enemy}'s ${label} hits {target}: {damage} damage.`;
}

const TIMES = ["", "once", "twice", "three times", "four times"];

/** What players read about it in battle: what it is and how it fights, in words; its numbers are on the screen. */
function descriptionOf({ size, type }: Monster, attacks: readonly string[], count: number, regenerates: boolean): string {
  const what = `${size ? `${size} ` : ""}${type}`;
  const names = attacks.length > 1 ? `${attacks.slice(0, -1).join(", ")} or ${attacks.at(-1) ?? ""}` : (attacks[0] ?? "");
  const often = count > 1 ? `, ${TIMES[count] ?? `${count} times`} a turn` : "";
  return `${what.charAt(0).toUpperCase()}${what.slice(1)}. It fights with ${names}${often}.${regenerates ? " Its wounds close every turn." : ""}`;
}

export function enemyOf(monster: Monster): Entry | undefined {
  const cut: string[] = [];
  const actions = monster.actions ?? [];
  const multiattack = actions.find(({ multiattack_type, name }) => multiattack_type !== undefined || name === "Multiattack");
  const attacks = actions.filter((action) => action !== multiattack).flatMap((action) => {
    const found = attackOf(action, monster, cut);
    if (!found) cut.push(action.dc ? `${action.name} (a saving throw)` : action.name);
    return found ? [found] : [];
  });
  // The one Multiattack names first goes first.
  const named = multiattack?.actions?.[0]?.action_name;
  const first = attacks.find(({ label }) => label === named) ?? attacks[0];
  if (!first) return undefined;
  const others = attacks.filter((attack) => attack !== first);

  const type = creatureTypeOf(monster.type);
  const skills: string[] = [];
  let regenerates: number | undefined;
  let stoppedBy: string[] | undefined;
  for (const { name, desc } of monster.special_abilities ?? []) {
    const skill = SKILLS[name];
    if (skill) skills.push(skill);
    else if (name === "Regeneration") {
      regenerates = Number(/regains (\d+) Hit Points/i.exec(desc)?.[1]) || undefined;
      const stop = /takes (\w+)(?: or (\w+))? damage/i.exec(desc);
      stoppedBy = stop ? [stop[1], stop[2]].filter((word): word is string => word !== undefined).map((word) => word.toLowerCase()) : undefined;
    } else cut.push(name);
  }
  for (const { name } of [...(monster.bonus_actions ?? []), ...(monster.reactions ?? [])]) cut.push(name);
  if ((monster.legendary_actions ?? []).length > 0) cut.push("Legendary actions");
  const skillOf = (index: string) => monster.proficiencies?.find(({ proficiency }) => proficiency.index === index)?.value;
  const sneak = skillOf("skill-stealth");
  const spot = skillOf("skill-perception");
  const saves = (monster.proficiencies ?? []).flatMap(({ proficiency: { index } }) => (index.startsWith("saving-throw-") ? [index.slice("saving-throw-".length)] : []));
  const immunities = monster.condition_immunities.map(({ index }) => index).filter((index) => CONDITION_IDS.includes(index));
  // Only plain damage types: "piercing damage from weapons wielded by…" is left out, and said.
  const plain = (ids: readonly string[], what: string) =>
    ids.filter((id) => {
      if (DAMAGE_TYPES.includes(id)) return true;
      cut.push(`${what}: ${id}`);
      return false;
    });
  const defenses = {
    weak: plain(monster.damage_vulnerabilities, "Vulnerable"),
    resists: plain(monster.damage_resistances, "Resists"),
    immune: plain(monster.damage_immunities, "Immune"),
  };
  const attackTypes = new Set(attacks.flatMap(({ damageType, attack }) => [damageType, ...(attack.extraDamage ?? []).map((part) => part.damageType)]));
  const damageTypes = new Set([...attackTypes, ...defenses.weak, ...defenses.resists, ...defenses.immune, ...(stoppedBy ?? [])]);

  const row = {
    type,
    ...Object.fromEntries(Object.entries(defenses).filter(([, ids]) => ids.length > 0)),
    hp: monster.hit_points,
    ac: monster.armor_class[0]?.value ?? 10,
    initiative: modifier(monster.dexterity),
    attack: {
      ...first.attack,
      count: attacksIn(multiattack),
      name: first.name,
      ...(others.length > 0 ? { or: others.map(({ attack: { bonus, ...other } }) => (bonus === first.attack.bonus ? other : { bonus, ...other })) } : {}),
    },
    stats: Object.fromEntries(STATS.map((stat, i) => [stat, monster[SCORES[i] ?? "strength"]])),
    ...(saves.length > 0 ? { saves } : {}),
    ...(sneak !== undefined || spot !== undefined ? { checks: { ...(sneak === undefined ? {} : { sneak }), ...(spot === undefined ? {} : { spot }) } } : {}),
    ...(immunities.length > 0 ? { conditionImmunities: immunities } : {}),
    ...(skills.length > 0 ? { skills } : {}),
    ...(regenerates ? { regenerates } : {}),
    ...(stoppedBy && stoppedBy.length > 0 ? { stoppedBy } : {}),
    xpReward: monster.xp,
    goldReward: goldOf(monster.xp),
  };
  const needs: Need[] = [
    { table: "enemyTypes", id: type },
    ...STATS.map((id): Need => ({ table: "stats", id })),
    // Its attacks' damage types it needs; those only in its defenses, it can go without.
    ...[...damageTypes].map((id): Need => (attackTypes.has(id) ? { table: "damageTypes", id } : { table: "damageTypes", id, optional: true })),
    ...skills.map((id): Need => ({ table: "skills", id, optional: true })),
    // What its attacks leave and what it never gets: it can go without them.
    ...[...new Set([...attacks.flatMap(({ attack }) => (attack.onHit ? [attack.onHit.condition] : [])), ...immunities])].map((id): Need => ({ table: "conditions", id, optional: true })),
  ];
  const dropped = monster.condition_immunities.length - immunities.length;
  if (dropped > 0) cut.push(`Immune to ${monster.condition_immunities.map(({ index }) => index).filter((index) => !immunities.includes(index)).join(", ")}`);
  const brief = [
    `${monster.size ?? ""} ${monster.type}, challenge ${crText(monster.challenge_rating)} (${monster.xp} XP).`.trim(),
    `AC ${row.ac}, ${monster.hit_points} HP.`,
    `Attacks${row.attack.count > 1 ? ` (${row.attack.count} a turn)` : ""}: ${attacks.map(({ label, attack }) => `${label} +${attack.bonus} (${attack.damage} ${attack.damageType}${(attack.extraDamage ?? []).map((part) => ` + ${part.damage} ${part.damageType}`).join("")})`).join(", ")}.`,
  ].join(" ");
  return {
    id: idOf(monster.index),
    row,
    text: { name: monster.name, description: descriptionOf(monster, [first, ...others].map(({ label }) => label), row.attack.count, regenerates !== undefined) },
    brief,
    ...(monster.image ? { picture: `https://www.dnd5eapi.co${monster.image}` } : {}),
    attacks: Object.fromEntries(attacks.map(({ name, label, attack }) => [name, { name: label, used: hitLineOf(label, attack.damageType, attack.ranged === true) }])),
    needs,
    cut,
    tags: { cr: monster.challenge_rating, type },
  };
}
