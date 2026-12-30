// Stats, damage types, creature types and items of the SRD, as this engine writes them.
import type { AbilityScore, DamageType, Equipment } from "./source";
import type { Entry } from "./types";

/** `goblin_warrior` of `goblin-warrior`: the engine's ids are snake case. */
export const idOf = (index: string): string => index.replaceAll("-", "_");

/** Dice this engine can roll: a flat number ("1") is a die that always rolls it. */
export const diceOf = (text: string): string => {
  const flat = /^\s*(\d+)\s*$/.exec(text);
  if (!flat) return text.replaceAll(" ", "");
  const value = Number(flat[1]);
  return value > 1 ? `1d1+${value - 1}` : "1d1";
};

const joined = (text: string | string[] | undefined): string => (Array.isArray(text) ? text.join(" ") : (text ?? "")).trim();
const firstSentence = (text: string | string[] | undefined): string => (joined(text).split(/(?<=\.)\s/)[0] ?? "").trim();

export const statOf = ({ index, name, full_name, description }: AbilityScore): Entry => ({
  id: index,
  row: {},
  text: { name: full_name, short: name, description: firstSentence(description) },
  brief: joined(description),
  needs: [],
  cut: [],
  tags: {},
});

/** Not the SRD's: the two groups its damage types go in. Weapons' types are physical, the rest magical. */
export const DAMAGE_GROUPS: readonly Entry[] = [
  { id: "physical", row: {}, text: { name: "Physical", description: "Weapons and blows: bludgeoning, piercing, slashing." }, brief: "A group: bludgeoning, piercing, slashing", needs: [], cut: [], tags: {} },
  { id: "magical", row: {}, text: { name: "Magical", description: "Spells and the elements: every type but bludgeoning, piercing and slashing." }, brief: "A group: every type but the physical ones", needs: [], cut: [], tags: {} },
];
const PHYSICAL = ["bludgeoning", "piercing", "slashing"];

/** A damage type in its group (which can be left out). */
export const damageTypeOf = ({ index, name, description }: DamageType): Entry => ({
  id: idOf(index),
  row: { of: PHYSICAL.includes(idOf(index)) ? "physical" : "magical" },
  text: joined(description) ? { name, description: `${joined(description).replace(/\.$/, "")}.` } : name,
  brief: joined(description) || `${name} damage.`,
  needs: [{ table: "damageTypes", id: PHYSICAL.includes(idOf(index)) ? "physical" : "magical", optional: true }],
  cut: [],
  tags: {},
});

/** The SRD's creature types, swarms in with what they are made of. */
export const CREATURE_TYPES = ["aberration", "beast", "celestial", "construct", "dragon", "elemental", "fey", "fiend", "giant", "humanoid", "monstrosity", "ooze", "plant", "undead"];

/** "swarm of tiny beasts" is a beast, "swarm of tiny undead" undead. */
export const creatureTypeOf = (type: string): string => {
  const found = CREATURE_TYPES.find((one) => type.toLowerCase().includes(one));
  return found ?? "beast";
};

/** What each creature type is, in a line. */
const CREATURE_WORDS: Readonly<Record<string, string>> = {
  aberration: "Alien minds and bodies from beyond the world.",
  beast: "Animals, natural or giant.",
  celestial: "Beings of the upper planes.",
  construct: "Things made, not born: golems, animated objects.",
  dragon: "Great scaled reptiles of old magic.",
  elemental: "Living fire, water, air or earth.",
  fey: "Creatures of magic tied to nature and the wild.",
  fiend: "Creatures of the lower planes.",
  giant: "Huge folk, like people but far larger.",
  humanoid: "People: humans, goblins, orcs and their kin.",
  monstrosity: "Monsters that are neither beasts nor anything else.",
  ooze: "Shapeless, creeping masses.",
  plant: "Plants and fungi that move and fight.",
  undead: "The dead, risen again.",
};

/** The SRD gives types no defenses; the undead and constructs don't sleep. */
export const enemyTypeOf = (id: string): Entry => ({
  id,
  row: id === "undead" || id === "construct" ? { sleepless: true } : {},
  text: { name: id.charAt(0).toUpperCase() + id.slice(1), description: `${CREATURE_WORDS[id] ?? ""}${id === "undead" || id === "construct" ? " They never sleep." : ""}`.trim() },
  brief: `${id.charAt(0).toUpperCase() + id.slice(1)}: one of the SRD's creature types. The SRD gives a type no defenses of its own: each monster says its own.${id === "undead" || id === "construct" ? " These don't sleep." : ""}`,
  needs: [],
  cut: [],
  tags: {},
});

const WEAPON_CATEGORIES = ["simple-weapons", "martial-weapons"];

/** A weapon of the SRD; none for the rest of the equipment, which this engine has no place for. */
export function weaponOf({ index, name, equipment_categories = [], damage, properties = [] }: Equipment): Entry | undefined {
  const categories = equipment_categories.map(({ index: category }) => category);
  const kind = WEAPON_CATEGORIES.find((category) => categories.includes(category));
  if (!damage || !kind) return undefined;
  const ranged = categories.includes("ranged-weapons");
  const damageType = idOf(damage.damage_type.index);
  return {
    id: idOf(index),
    row: { type: "weapon", damage: diceOf(damage.damage_dice), damageType, ...(ranged ? { ranged: true } : {}) },
    text: { name },
    brief: `${kind === "simple-weapons" ? "Simple" : "Martial"} ${ranged ? "ranged" : "melee"} weapon: ${damage.damage_dice} ${damage.damage_type.index} damage.${properties.length > 0 ? ` ${properties.map((property) => property.name ?? property.index).join(", ")}.` : ""}`,
    needs: [{ table: "damageTypes", id: damageType }],
    cut: properties.length > 0 ? [`Properties: ${properties.map((property) => property.name ?? property.index).join(", ")}`] : [],
    tags: { type: kind === "simple-weapons" ? "simple" : "martial" },
  };
}

/** Potions and things thrown, written by hand: the SRD says what they do only in words. */
export const OTHER_ITEMS: readonly Entry[] = [
  {
    id: "potion_of_healing",
    row: { type: "potion", effect: { hp: "2d4+2" } },
    text: { name: "Potion of Healing", description: "Restores {hp} HP." },
    brief: "A magic potion: drinking it restores 2d4 + 2 Hit Points.",
    needs: [],
    cut: [],
    tags: { type: "potion" },
  },
  {
    id: "alchemists_fire",
    row: { type: "throwable", damage: "1d4", damageType: "fire" },
    text: { name: "Alchemist's Fire", description: "throw it at one enemy in battle: {damage} fire damage" },
    brief: "A flask of sticky fire: thrown, it sets the target burning for 1d4 fire damage.",
    needs: [{ table: "damageTypes", id: "fire" }],
    cut: ["It burns only once, not each turn"],
    tags: { type: "throwable" },
  },
  {
    id: "holy_water",
    row: { type: "throwable", damage: "2d8", damageType: "radiant" },
    text: { name: "Holy Water", description: "throw it at one enemy in battle: {damage} radiant damage" },
    brief: "A flask of blessed water: thrown at a fiend or an undead, it deals 2d8 radiant damage.",
    needs: [{ table: "damageTypes", id: "radiant" }],
    cut: ["It hurts every enemy, not only fiends and the undead"],
    tags: { type: "throwable" },
  },
];

/** The skills of monsters the engine can do. */
export const MONSTER_SKILLS: readonly Entry[] = [
  {
    id: "pack_tactics",
    row: { cost: "passive", effects: [{ do: "roll", when: "always", gives: "advantage", if: "pack" }] },
    text: { name: "Pack Tactics", description: "by itself: it attacks with {advantage} while another of its pack still stands" },
    brief: "A monster's trait: it has Advantage on its attacks while an ally is near the target.",
    needs: [],
    cut: [],
    tags: {},
  },
];
