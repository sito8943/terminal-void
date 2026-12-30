// Sparring: the hero fights another hero, made up for each fight from the game's races, classes, genders and names.

import { startBattle } from "../battle";
import type { BattleSpar } from "../battle/types";
import { createCharacter, heroRacesOf, playableSubracesOf, raceOf } from "../character";
import { entryOf, lookup, type GameData, type RoomSpar } from "../game-data";
import { fail, line, msg, nameOf } from "../messages";
import { nameFor } from "../names";
import { pick, randInt, type Rng } from "../rng";
import { skillsOf } from "../skills";
import { spellsOf } from "../spells";
import { armorClass, attackBonus, damageBonus, heroInitiative, maxHp, maxMp, spellDc, statScores } from "../stats";
import type { StepResult } from "../step/types";
import type { Character, Enemy, GameState, Skill, SkillEffect, Spell } from "../types";
import { SPAR_DEFAULTS } from "./constants";

/** The room's sparring rules with the defaults filled in; undefined where the hero can't spar. */
export function sparRules(game: GameData, room: string): (Required<RoomSpar>) | undefined {
  const spar = entryOf(game.rooms, room)?.spar;
  if (!spar || Object.keys(game.classes).length === 0) return undefined;
  return { levels: spar.levels ?? SPAR_DEFAULTS.levels, onLoss: spar.onLoss ?? SPAR_DEFAULTS.onLoss, xpShare: spar.xpShare ?? SPAR_DEFAULTS.xpShare };
}

/** The blocks an enemy can use (the checker's `ENEMY_BLOCKS`); extra damage only on a wounded target. */
const ENEMY_BLOCKS: readonly string[] = ["summon", "heal", "extraActions", "attacks", "critFrom", "extraDamage", "packTactics", "conceal", "gainCondition"];

const enemyCan = (effect: SkillEffect): boolean => ENEMY_BLOCKS.includes(effect.do) && (effect.do !== "extraDamage" || effect.when === "wounded");

/** A skill the opponent can use as an enemy would: all of its blocks are ones enemies know. */
const usableSkill = ({ effects }: Skill): boolean => effects.length > 0 && effects.every(enemyCan);

/** A spell the opponent can cast at the hero: not a reaction (a shield), not on itself, and not one that follows a hit or only marks. */
const usableSpell = ({ reaction, target, afterHit, marks }: Spell): boolean => !reaction && target !== "self" && !afterHit && !marks;

/** The race a made-up hero is of: one a hero could pick, a subrace where the race has some. Undefined in a game without races. */
function raceFor(game: GameData, rng: Rng): string | undefined {
  const races = heroRacesOf(game);
  if (races.length === 0) return undefined;
  const race = pick(rng, races);
  const subraces = playableSubracesOf(game, race);
  return subraces.length > 0 ? pick(rng, subraces) : race;
}

/**
 * A hero made up for a fight, turned into an enemy: level within the room's `levels` of the hero's (1 to the last level), a race,
 * class and gender the game offers, a name from its dictionary. Its numbers are the ones a hero of that class, race and level has;
 * it fights with the class's starter weapon and uses the skills and spells its class knows at that level that enemies can use.
 * It gives no XP, gold or drops of its own (`hero` says it is not a row of `enemies`).
 */
export function sparOpponent(game: GameData, hero: Character, room: string, rng: Rng): Enemy {
  const { levels } = sparRules(game, room) ?? { levels: SPAR_DEFAULTS.levels };
  const level = Math.min(Math.max(hero.level + randInt(rng, Math.min(...levels), Math.max(...levels)), 1), game.rules.maxLevel);
  const raceKey = raceFor(game, rng);
  const classKey = pick(rng, Object.keys(game.classes));
  const genders = Object.keys(game.genders ?? {});
  const genderKey = genders.length > 0 ? pick(rng, genders) : undefined;
  const name = nameFor(game, raceKey, genderKey, rng);

  const base = createCharacter(game, name ?? "", classKey, raceKey, genderKey);
  const c: Character = { ...base, level, hp: maxHp(game, base.stats, level), mp: maxMp(game, base.stats, level) };
  const race = raceOf(game, c.race);
  const skills = skillsOf(game, c).filter((key) => usableSkill(lookup(game, "skills", key)));
  const spells = spellsOf(game, c).filter((key) => usableSpell(lookup(game, "spells", key)));
  const { weapon } = c;
  const scores = statScores(game, c);

  return {
    id: "spar",
    hero: { ...(name !== undefined && { name }), ...(c.race && { race: c.race }), class: classKey, ...(c.gender && { gender: c.gender }), level },
    hp: c.hp,
    maxHp: c.hp,
    ac: armorClass(game, c),
    initiative: heroInitiative(game, c),
    attack: {
      bonus: attackBonus(game, c),
      count: 1,
      damage: { ...weapon.damage, bonus: weapon.damage.bonus + damageBonus(game, c) },
      ...(weapon.damageType && { damageType: weapon.damageType }),
      ...(weapon.extraDamage && { extraDamage: weapon.extraDamage }),
      ...(weapon.ranged && { ranged: true }),
    },
    ...(scores.length > 0 && { stats: Object.fromEntries(scores.map(({ stat, score }) => [stat, score])) }),
    ...(c.stats.saves && { saves: c.stats.saves }),
    ...(race?.weak && { weak: race.weak }),
    ...(race?.resists && { resists: race.resists }),
    ...(race?.immune && { immune: race.immune }),
    ...(race?.absorbs && { absorbs: race.absorbs }),
    ...(race?.regeneratesHp && { regenerates: Math.max(Math.floor(c.hp * race.regeneratesHp), 1) }),
    ...(race?.regeneratesMp && spells.length > 0 && { regeneratesMp: race.regeneratesMp }),
    ...(race?.conditionImmunities && { conditionImmunities: race.conditionImmunities }),
    ...(skills.length > 0 && { skills }),
    ...(spells.length > 0 && { spells, mp: c.mp, maxMp: c.mp, spellDc: spellDc(game, c) }),
    xpReward: 0,
    goldReward: 0,
  };
}

/** Starts a sparring fight in the hero's room, if it has sparring: one opponent made up with the rng, and the usual battle. */
export function startSpar(game: GameData, state: GameState, c: Character, rng: Rng): StepResult {
  const rules = sparRules(game, state.room);
  if (!rules) return fail(state, line("error.noSparHere", "error"));
  // A practice fight: the hero goes in rested, with full HP and MP.
  const ready = { ...c, hp: maxHp(game, c.stats, c.level), mp: maxMp(game, c.stats, c.level) };
  const enemy = sparOpponent(game, ready, state.room, rng);
  const spar: BattleSpar = { onLoss: rules.onLoss, xpShare: rules.xpShare };
  return startBattle(game, { ...state, character: ready }, ready, [enemy], rng, { intro: [msg("spar.start", { enemy: nameOf(enemy) }, "warn")], spar });
}
