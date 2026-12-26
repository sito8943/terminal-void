// The SRD's classes and species as this engine's classes and races, and the class features it can do, written by hand as skills.
import { idOf } from "./basics";
import type { Ref } from "./source";
import type { Entry, Need } from "./types";

/** A class of the SRD: only the fields read here. */
export interface SrdClass {
  index: string;
  name: string;
  hit_die: number;
  saving_throws: Ref[];
  proficiencies: Ref[];
}

/** A species of the SRD: only the fields read here. */
export interface SrdSpecies {
  index: string;
  name: string;
}

const STAT_IDS = ["str", "dex", "con", "int", "wis", "cha"] as const;

/**
 * What the SRD leaves to the player, chosen here: the stat each class fights or casts with (16, as in Terminal Void's NOTES), CON 14,
 * the rest from the standard array; and the weapon it starts with, from its starting equipment.
 */
const CHOSEN: Readonly<Record<string, { main: string; stats: readonly number[]; weapon: string }>> = {
  barbarian: { main: "str", stats: [16, 13, 14, 8, 12, 10], weapon: "greataxe" },
  bard: { main: "cha", stats: [8, 13, 14, 10, 12, 16], weapon: "dagger" },
  cleric: { main: "wis", stats: [12, 10, 14, 8, 16, 13], weapon: "mace" },
  druid: { main: "wis", stats: [8, 12, 14, 13, 16, 10], weapon: "quarterstaff" },
  fighter: { main: "str", stats: [16, 12, 14, 8, 13, 10], weapon: "greatsword" },
  monk: { main: "dex", stats: [10, 16, 14, 8, 13, 12], weapon: "spear" },
  paladin: { main: "str", stats: [16, 8, 14, 10, 12, 13], weapon: "longsword" },
  ranger: { main: "dex", stats: [10, 16, 14, 8, 13, 12], weapon: "longbow" },
  rogue: { main: "dex", stats: [8, 16, 14, 13, 10, 12], weapon: "shortsword" },
  sorcerer: { main: "cha", stats: [8, 13, 14, 10, 12, 16], weapon: "dagger" },
  warlock: { main: "cha", stats: [8, 13, 14, 12, 10, 16], weapon: "dagger" },
  wizard: { main: "int", stats: [8, 13, 14, 16, 12, 10], weapon: "quarterstaff" },
};

/** Armor by its training: what it wears from level 1, and the better one it has by level 5. */
const ARMOR: Readonly<Record<string, { armor: readonly (readonly [number, number])[]; armorStatMax?: number; said: string }>> = {
  heavy: { armor: [[1, 16], [5, 18]], armorStatMax: 0, said: "chain mail (16), then plate (18), no DEX" },
  medium: { armor: [[1, 14], [5, 15]], armorStatMax: 2, said: "scale mail (14), then half plate (15), DEX up to +2" },
  light: { armor: [[1, 11], [5, 12]], said: "leather (11), then studded leather (12), with DEX" },
  none: { armor: [[1, 10]], said: "no armor (10), with DEX" },
};

/** Its armor training: the heaviest it has. */
function trainingOf(proficiencies: readonly Ref[]): string {
  const has = (index: string) => proficiencies.some((one) => one.index === index);
  if (has("all-armor") || has("heavy-armor")) return "heavy";
  if (has("medium-armor")) return "medium";
  return has("light-armor") ? "light" : "none";
}

/** What some classes have instead of armor, which nothing here can add. */
const OWN_CUTS: Readonly<Record<string, readonly string[]>> = {
  barbarian: ["Rage", "Unarmored Defense (CON to AC)"],
  monk: ["Martial Arts", "Unarmored Defense (WIS to AC)"],
  paladin: ["Lay on Hands"],
  cleric: ["Channel Divinity"],
  druid: ["Wild Shape"],
  bard: ["Bardic Inspiration"],
  sorcerer: ["Metamagic"],
  warlock: ["Eldritch Invocations"],
};

/** One class of the SRD; none for one nothing is chosen for. */
export function classOf({ index, name, hit_die: hitDie, saving_throws: saves, proficiencies }: SrdClass): Entry | undefined {
  const chosen = CHOSEN[index];
  if (!chosen) return undefined;
  const training = trainingOf(proficiencies);
  const armor = ARMOR[training] ?? { armor: [[1, 10]], said: "" };
  const id = idOf(index);
  const skills = CLASS_SKILLS.filter(({ row }) => Object.hasOwn((row.classes ?? {}) as object, id)).map(({ id: skill }) => skill);
  const needs: Need[] = [...STAT_IDS.map((stat): Need => ({ table: "stats", id: stat })), { table: "items", id: chosen.weapon }, ...skills.map((skill): Need => ({ table: "skills", id: skill, optional: true }))];
  return {
    id,
    row: {
      hitDie,
      armor: armor.armor,
      ...(armor.armorStatMax === undefined ? {} : { armorStatMax: armor.armorStatMax }),
      saves: saves.map(({ index: stat }) => stat),
      mainStat: chosen.main,
      stats: Object.fromEntries(STAT_IDS.map((stat, i) => [stat, chosen.stats[i] ?? 10])),
    },
    text: name,
    game: [{ path: ["starterWeapons", id], value: chosen.weapon }],
    brief: `Hit die d${hitDie}; saves ${saves.map(({ index: stat }) => stat.toUpperCase()).join(" and ")}; fights with ${chosen.main.toUpperCase()} (16); armor: ${armor.said}; starts with a ${chosen.weapon.replaceAll("_", " ")}.`,
    needs,
    cut: [
      ...(proficiencies.some((one) => one.index === "shields") ? ["Shields"] : []),
      ...(OWN_CUTS[index] ?? []),
      "Subclasses",
      "Skill and tool proficiencies",
    ],
    tags: {},
  };
}

/** The class features the engine can do, written by hand with the SRD's numbers; `classes` by the SRD's ids, at the level each gets it. */
export const CLASS_SKILLS: readonly Entry[] = [
  {
    id: "second_wind",
    row: { classes: { fighter: 1 }, target: "self", cost: "bonus", uses: 2, effects: [{ do: "heal", dice: "1d10", perLevel: 1 }] },
    text: { name: "Second Wind", description: "bonus action: recover {dice} + your level HP" },
    brief: "Fighter, level 1: a bonus action to regain 1d10 + your level HP, twice per battle.",
    needs: [],
    cut: ["Uses come back on a long rest: here, each battle"],
    tags: { level: 1, classes: ["fighter"] },
  },
  {
    id: "action_surge",
    row: { classes: { fighter: 2 }, target: "self", cost: "free", uses: 1, effects: [{ do: "extraActions", count: 1 }] },
    text: { name: "Action Surge", description: "extra actions this turn: {count}" },
    brief: "Fighter, level 2: one more action this turn, once per battle.",
    needs: [],
    cut: [],
    tags: { level: 2, classes: ["fighter"] },
  },
  {
    id: "extra_attack",
    row: { classes: { barbarian: 5, fighter: 5, monk: 5, paladin: 5, ranger: 5 }, target: "self", cost: "passive", effects: [{ do: "attacks", count: 2 }] },
    text: { name: "Extra Attack", description: "by itself: {count} attacks with each attack action" },
    brief: "Barbarian, Fighter, Monk, Paladin and Ranger, level 5: two attacks with each Attack action.",
    needs: [],
    cut: ["The Fighter's third and fourth attacks (levels 11, 20)"],
    tags: { level: 5, classes: ["barbarian", "fighter", "monk", "paladin", "ranger"] },
  },
  {
    id: "sneak_attack",
    row: { classes: { rogue: 1 }, target: "self", cost: "passive", effects: [{ do: "extraDamage", dice: "1d6", when: "advantage", oncePerTurn: true, moreDieEvery: 2 }] },
    text: { name: "Sneak Attack", description: "by itself, once per turn: +{dice} damage when you attack with {advantage}; one more die every {every} levels" },
    brief: "Rogue, level 1: once per turn, 1d6 more damage when you attack with advantage, one more die every two levels.",
    needs: [],
    cut: ["When an ally is next to the target: here, only with advantage"],
    tags: { level: 1, classes: ["rogue"] },
  },
  {
    id: "hide",
    row: { classes: { rogue: 2 }, target: "self", cost: "bonus", effects: [{ do: "conceal", check: "sneak", target: 15 }] },
    text: { name: "Hide", description: "bonus action, a sneak check (DEX) against {target}: enemies attack you with {disadvantage}, and your next attack has {advantage}; each enemy looks for you before attacking" },
    brief: "Rogue, level 2 (Cunning Action): hide as a bonus action, a Stealth check against 15.",
    needs: [],
    cut: ["Dash and Disengage"],
    tags: { level: 2, classes: ["rogue"] },
  },
  {
    id: "steady_aim",
    row: { classes: { rogue: 3 }, target: "self", cost: "bonus", effects: [{ do: "aim" }] },
    text: { name: "Steady Aim", description: "bonus action: your next attack this turn has {advantage}" },
    brief: "Rogue, level 3: a bonus action for advantage on your next attack this turn.",
    needs: [],
    cut: [],
    tags: { level: 3, classes: ["rogue"] },
  },
  {
    id: "uncanny_dodge",
    row: { classes: { rogue: 5 }, target: "self", cost: "reaction", effects: [{ do: "softenHit", takes: 0.5 }] },
    text: { name: "Uncanny Dodge", description: "reaction: you take only {takes}% of the first hit's damage, by itself" },
    brief: "Rogue, level 5: a reaction to halve the damage of a hit.",
    needs: [],
    cut: [],
    tags: { level: 5, classes: ["rogue"] },
  },
  {
    id: "reliable_talent",
    row: { classes: { rogue: 7 }, target: "self", cost: "passive", effects: [{ do: "minimumRoll", roll: 10 }] },
    text: { name: "Reliable Talent", description: "by itself: you never roll under {roll} when sneaking or hiding" },
    brief: "Rogue, level 7: a d20 of 9 or less counts as 10 on checks you are trained in.",
    needs: [],
    cut: [],
    tags: { level: 7, classes: ["rogue"] },
  },
  {
    id: "hunters_mark",
    row: { classes: { ranger: 1 }, target: "enemy", cost: "bonus", effects: [{ do: "markEnemy" }, { do: "extraDamage", dice: "1d6", when: "marked" }] },
    text: { name: "Hunter's Mark", description: "bonus action: +{dice} damage with every hit on that enemy, until it falls" },
    brief: "Ranger, level 1 (Favored Enemy): Hunter's Mark, 1d6 more damage with every hit on the marked enemy.",
    needs: [],
    cut: ["A spell with uses: here a skill, as often as the bonus action allows"],
    tags: { level: 1, classes: ["ranger"] },
  },
];

/** What each species has that the engine can do, and what it leaves out. The 2024 species add no stats. */
const SPECIES: Readonly<Record<string, { row: Readonly<Record<string, unknown>>; needs: readonly Need[]; cut: readonly string[]; brief: string }>> = {
  dragonborn: { row: {}, needs: [], cut: ["Draconic Ancestry (a resistance and a breath weapon by color)", "Darkvision"], brief: "Draconic Ancestry and its breath weapon are left out: it comes with nothing of its own." },
  dwarf: { row: { resists: ["poison"], hpPerLevel: 1 }, needs: [{ table: "damageTypes", id: "poison" }], cut: ["Advantage against the poisoned condition", "Darkvision", "Stonecunning"], brief: "Resists poison (Dwarven Resilience); 1 more HP every level (Dwarven Toughness)." },
  elf: { row: { conditionImmunities: ["asleep"] }, needs: [], cut: ["Advantage against the charmed condition", "Darkvision", "Keen Senses", "Elven Lineages"], brief: "Magic can't put it to sleep (Trance)." },
  gnome: { row: { magicResistance: true }, needs: [], cut: ["Only INT, WIS and CHA saves: here, every save against spells", "Darkvision", "Gnomish Lineages"], brief: "Advantage on saves against spells (Gnomish Cunning)." },
  goliath: { row: {}, needs: [], cut: ["Giant Ancestry", "Large Form", "Powerful Build"], brief: "Its giant gifts are left out: it comes with nothing of its own." },
  halfling: { row: {}, needs: [], cut: ["Brave (advantage against the frightened condition)", "Luck (rerolls a 1)", "Halfling Nimbleness"], brief: "Brave and Luck are left out: it comes with nothing of its own." },
  human: { row: {}, needs: [], cut: ["Resourceful", "Skillful", "Versatile"], brief: "Its gifts are choices this game doesn't have: it comes with nothing of its own." },
  orc: { row: {}, needs: [], cut: ["Adrenaline Rush", "Relentless Endurance", "Darkvision"], brief: "Adrenaline Rush and Relentless Endurance are left out: it comes with nothing of its own." },
  tiefling: { row: { resists: ["fire"] }, needs: [{ table: "damageTypes", id: "fire" }], cut: ["The Abyssal (poison) and Chthonic (necrotic) legacies: here, the Infernal one", "Its legacy's spells", "Darkvision"], brief: "Resists fire (Infernal Legacy)." },
};

/** One species of the SRD as a race. */
export function raceOf({ index, name }: SrdSpecies): Entry | undefined {
  const species = SPECIES[index];
  if (!species) return undefined;
  return { id: idOf(index), row: species.row, text: name, brief: species.brief, needs: species.needs, cut: [...species.cut, "Size and speed"], tags: {} };
}
