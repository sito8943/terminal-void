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

const firstSentence = (text: string | string[] | undefined): string => {
  const all = Array.isArray(text) ? text.join(" ") : (text ?? "");
  return (all.split(/(?<=\.)\s/)[0] ?? "").trim();
};

export const statOf = ({ index, name, full_name, description }: AbilityScore): Entry => ({
  id: index,
  row: {},
  text: { name: full_name, short: name, description: firstSentence(description) },
  needs: [],
  cut: [],
  tags: {},
});

export const damageTypeOf = ({ index, name }: DamageType): Entry => ({ id: idOf(index), row: {}, text: name, needs: [], cut: [], tags: {} });

/** The SRD's creature types, swarms in with what they are made of. */
export const CREATURE_TYPES = ["aberration", "beast", "celestial", "construct", "dragon", "elemental", "fey", "fiend", "giant", "humanoid", "monstrosity", "ooze", "plant", "undead"];

/** "swarm of tiny beasts" is a beast, "swarm of tiny undead" undead. */
export const creatureTypeOf = (type: string): string => {
  const found = CREATURE_TYPES.find((one) => type.toLowerCase().includes(one));
  return found ?? "beast";
};

/** The SRD gives types no defenses; the undead and constructs don't sleep. */
export const enemyTypeOf = (id: string): Entry => ({
  id,
  row: id === "undead" || id === "construct" ? { sleepless: true } : {},
  text: id.charAt(0).toUpperCase() + id.slice(1),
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
    needs: [],
    cut: [],
    tags: { type: "potion" },
  },
  {
    id: "alchemists_fire",
    row: { type: "throwable", damage: "1d4", damageType: "fire" },
    text: { name: "Alchemist's Fire", description: "throw it at one enemy in battle: {damage} fire damage" },
    needs: [{ table: "damageTypes", id: "fire" }],
    cut: ["It burns only once, not each turn"],
    tags: { type: "throwable" },
  },
  {
    id: "holy_water",
    row: { type: "throwable", damage: "2d8", damageType: "radiant" },
    text: { name: "Holy Water", description: "throw it at one enemy in battle: {damage} radiant damage" },
    needs: [{ table: "damageTypes", id: "radiant" }],
    cut: ["It hurts every enemy, not only fiends and the undead"],
    tags: { type: "throwable" },
  },
];

/** The skills of monsters the engine can do. */
export const MONSTER_SKILLS: readonly Entry[] = [
  {
    id: "pack_tactics",
    row: { target: "self", cost: "passive", effects: [{ do: "packTactics" }] },
    text: { name: "Pack Tactics", description: "by itself: it attacks with {advantage} while another of its pack still stands" },
    needs: [],
    cut: [],
    tags: {},
  },
];
