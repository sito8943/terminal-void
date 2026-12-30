// The SRD's spells a battle here can cast: damage by an attack roll or a save, and conditions by a save. What a spell does besides
// is left out, and said; healing, buffs and spells for outside battle are not here.
import { idOf } from "./basics";
import { CONDITION_IDS } from "./conditions";
import type { Spell } from "./source";
import type { Entry, Need } from "./types";

/** MP by spell level, as Terminal Void's NOTES say: a cantrip is free. */
const COSTS = [0, 2, 3, 5, 6, 7, 9, 10, 11, 13];
/** Paladins and rangers get each spell level later than the others. */
const HALF_CASTERS = ["paladin", "ranger"];
const SAVES: Readonly<Record<string, string>> = { strength: "str", dexterity: "dex", constitution: "con", intelligence: "int", wisdom: "wis", charisma: "cha" };
const COUNTS: Readonly<Record<string, number>> = { two: 2, three: 3, four: 4, five: 5 };

/** Conditions from the one that hinders most: a spell that leaves several gives this one. */
const SEVERITY = ["petrified", "paralyzed", "stunned", "unconscious", "incapacitated", "restrained", "grappled", "blinded", "frightened", "poisoned", "charmed", "prone", "deafened"];

/** Out of battle, or doing something a condition here can't say. */
const SKIPPED = new Set([
  "animal-friendship", "antipathy-sympathy", "compulsion", "conjure-elemental", "contact-other-plane", "contagion", "dimension-door", "divine-favor",
  "divine-smite", "divine-word", "dream", "faerie-fire", "faithful-hound", "fire-shield", "gaseous-form", "geas", "holy-aura", "imprisonment",
  "mass-suggestion", "modify-memory", "suggestion", "telekinesis",
]);

/** Who fails the save against its damage runs away. */
const DRIVES_AWAY = new Set(["dissonant-whispers"]);

/** Zones, walls and clouds: they hurt every enemy, now and at the end of each of its turns, while their caster keeps them up. */
const LINGERS = new Set([
  "black-tentacles", "blade-barrier", "cloudkill", "conjure-animals", "conjure-celestial", "conjure-woodland-beings", "flaming-sphere", "incendiary-cloud",
  "insect-plague", "moonbeam", "spirit-guardians", "wall-of-fire", "wall-of-thorns",
]);

/** While their caster keeps them up they are used again on later turns, for nothing. */
const REPEATS = new Set(["arcane-hand", "call-lightning", "control-water", "heat-metal", "sunbeam", "vampiric-touch"]);
/** The ones of those that take a bonus action to use again. */
const REPEATS_AS_BONUS = new Set(["arcane-hand", "heat-metal"]);

/** What a spell does: the "effects" of its row. */
type Effects = readonly Readonly<Record<string, unknown>>[];

/** Written by hand: the SRD says what they do only in words the reading below can't follow. */
const BY_HAND: Readonly<Record<string, { reaction?: true; effects: Effects; description: string; cut: readonly string[] }>> = {
  "magic-missile": { effects: [{ do: "damage", dice: "1d4+1", damageType: "force", hits: 3 }], description: "{hits} darts of {dice} damage; never misses", cut: [] },
  shield: { reaction: true, effects: [{ do: "armor", when: "hurt", ac: 5, stops: ["magic_missile"] }], description: "reaction: +{ac} armor until your next turn, by itself when it stops a hit or a Magic Missile", cut: [] },
  sleep: { effects: [{ do: "condition", to: "enemies", condition: "incapacitated", becomes: "asleep", save: "wis" }], description: "every enemy that fails its save is incapacitated until its next turn, then it saves again or falls asleep; damage wakes it up", cut: ["It lasts 1 minute: here, as long as Asleep does"] },
  "flesh-to-stone": { effects: [{ do: "condition", condition: "restrained", becomes: "petrified", save: "con" }], description: "an enemy that fails its save is restrained until its next turn, then it saves again or turns to stone", cut: ["Three saves of each kind decide it: here, the second one does", "Stone for good if it is kept up for the whole minute"] },
};

/** The level a class casts it at: cantrips from the start; a spell level later for paladins and rangers. */
export const classLevelOf = (spellLevel: number, cls: string): number => (spellLevel === 0 ? 1 : HALF_CASTERS.includes(cls) ? 4 * spellLevel - 3 : 2 * spellLevel - 1);

/** The classes that cast it, at the level they get it: paladins and rangers never get spells above the 5th. */
const classesOf = ({ classes, level }: Spell): Record<string, number> =>
  Object.fromEntries(classes.filter(({ index }) => !(HALF_CASTERS.includes(index) && level > 5)).map(({ index }) => [idOf(index), classLevelOf(level, index)]));

const lower = (text: string): string => text.charAt(0).toLowerCase() + text.slice(1);

/** One spell of the SRD; none for one a battle here can't cast. */
export function spellOf(spell: Spell): Entry | undefined {
  const { index, name, level, description, duration, casting_time: time } = spell;
  if (SKIPPED.has(index)) return undefined;
  const classes = classesOf(spell);
  const cut: string[] = [];
  const hand = BY_HAND[index];
  const isBonus = time === "Bonus Action";
  if (!hand && time !== "Action" && !isBonus) return undefined;
  if (isBonus) cut.push("A bonus action: here it takes the action");
  if (spell.higher_level) cut.push("Stronger in a higher slot");
  const save = SAVES[/(Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma) saving throw/i.exec(description)?.[1]?.toLowerCase() ?? ""];
  const isArea = /\b(Sphere|Cone|Line|Cube|Emanation|Cylinder)\b/.test(description);
  const dice = spell.damage?.damage_at_slot_level?.[String(level)] ?? spell.damage?.damage_at_character_level?.["1"];
  const damageType = spell.damage?.damage_type ? idOf(spell.damage.damage_type.index) : undefined;
  const lasts = duration !== "Instantaneous" && duration !== "1 round";

  let effects: Effects;
  let said: string;
  if (hand) {
    effects = hand.effects;
    said = hand.description;
    cut.push(...hand.cut);
  } else if (dice && damageType && (spell.attack_type || save)) {
    if (!/^\d+d\d+(\s*\+\s*\d+)?$/.test(dice)) return undefined;
    // Rays and beams each make an attack; a cantrip's more beams at higher levels are its dice here.
    const many = spell.attack_type && level > 0 ? /\b(two|three|four|five) (?:\w+ )?(?:rays|beams|bolts|darts)\b/i.exec(description)?.[1] : undefined;
    const hits = COUNTS[many?.toLowerCase() ?? ""] ?? 1;
    const drain = /regain(?:s)? Hit Points equal to half/i.test(description) ? 0.5 : undefined;
    const isForAll = !spell.attack_type && (isArea || LINGERS.has(index));
    const harm = {
      do: "damage",
      ...(isForAll ? { to: "enemies" } : {}),
      dice: dice.replaceAll(" ", ""),
      damageType,
      ...(spell.attack_type ? { roll: "attack" } : { save }),
      ...(hits > 1 ? { hits } : {}),
    };
    effects = [
      harm,
      ...(LINGERS.has(index) ? [{ ...harm, when: "turnEnd" }] : []),
      ...(drain ? [{ do: "heal", when: "hit", share: drain }] : []),
      ...(DRIVES_AWAY.has(index) ? [{ do: "runAway", when: "hit" }] : []),
    ];
    said = spell.attack_type
      ? hits > 1
        ? "{hits} attacks of {dice} damage"
        : drain
          ? "attack: {dice} damage, and you recover {drain}% of it"
          : "attack: {dice} damage"
      : isForAll
        ? "{dice} damage to every enemy, half if they save"
        : "{dice} damage to one enemy, half if it saves";
    if (DRIVES_AWAY.has(index)) said += "; if it fails, it runs, and you strike at it with your melee weapon if your reaction is free";
    if (LINGERS.has(index)) said += ", now and at the end of each of their turns while you keep it up";
    else if (REPEATS.has(index)) said += "; while you keep it up, casting it again is free";
    else if (lasts) cut.push(`It lasts (${lower(duration)}): here it hurts once`);
    if (REPEATS_AS_BONUS.has(index)) cut.push("A bonus action to use it again: here it takes the action");
    if (!spell.attack_type && !/half as much damage/i.test(description)) cut.push("No damage on a save: here, half");
    const others = [...description.matchAll(/the (\w+) condition/gi)].map(([, word]) => word?.toLowerCase() ?? "").filter((word) => CONDITION_IDS.includes(word));
    if (others.length > 0) cut.push(`It also leaves ${[...new Set(others)].join(", ")}`);
  } else {
    // Invisible helps whoever has it: not something to cast on an enemy. Of several, the one that hinders most.
    const named = [...new Set([...description.matchAll(/the (\w+) condition/gi)].map(([, word]) => word?.toLowerCase() ?? ""))].filter((word) => CONDITION_IDS.includes(word) && word !== "invisible");
    const condition = SEVERITY.find((one) => named.includes(one));
    if (!condition || !save || dice) return undefined;
    effects = [{ do: "condition", ...(isArea ? { to: "enemies" } : {}), condition, save }];
    said = `${isArea ? "every enemy" : "an enemy"} that fails its save is ${condition}`;
    const rest = named.filter((one) => one !== condition);
    if (rest.length > 0) cut.push(`It also leaves ${rest.join(", ")}`);
    if (duration !== "Instantaneous") cut.push(`It lasts ${lower(duration)}: here, as long as the condition does`);
  }

  // Keeping it up has to be for something: a spell that only hurts once would lose the one its caster had, for nothing.
  const leaves = effects.some((effect) => effect.do === "condition");
  const isKept = spell.concentration && (leaves || LINGERS.has(index) || REPEATS.has(index));
  if (isKept && leaves) said += ". You have to keep it up";

  const needs = effects.flatMap((effect): Need[] => [
    ...(Array.isArray(effect.stops) ? effect.stops.map((id: string) => ({ table: "spells" as const, id, optional: true as const })) : []),
    ...(typeof effect.damageType === "string" ? [{ table: "damageTypes" as const, id: effect.damageType }] : []),
    ...[effect.condition, effect.becomes].flatMap((id): Need[] => (typeof id === "string" && id !== "asleep" ? [{ table: "conditions", id }] : [])),
  ]);
  return {
    id: idOf(index),
    row: {
      ...(Object.keys(classes).length > 0 ? { classes } : {}),
      ...(level === 0 ? { cantrip: true } : {}),
      ...(hand?.reaction ? { reaction: true } : {}),
      ...(isKept ? { concentration: true } : {}),
      ...(isKept && REPEATS.has(index) ? { repeats: true } : {}),
      cost: COSTS[level] ?? COSTS.at(-1),
      effects,
    },
    text: { name, description: said },
    brief: `${level === 0 ? "Cantrip" : `Level ${level}`}${spell.classes.length > 0 ? ` (${spell.classes.map(({ name: who, index: id }) => who ?? id).join(", ")})` : ""}. ${description.split("\n")[0]?.trim() ?? ""}`,
    needs,
    cut: [...new Set(cut)],
    tags: { level, classes: Object.keys(classes) },
  };
}
