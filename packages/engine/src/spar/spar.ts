// Sparring: the hero fights another hero, made up for each fight from the game's races, classes, genders and names, or one of the
// enemies the room names.

import { startBattle } from "../battle";
import type { BattleSpar } from "../battle/types";
import { createCharacter, createEnemy, heroRacesOf, playableSubracesOf, raceOf } from "../character";
import { entryOf, lookup, type GameData, type RoomSpar } from "../game-data";
import { fail, line, msg, nameOf } from "../messages";
import { nameFor } from "../names";
import { pick, randInt, type Rng } from "../rng";
import { isUsed, toOf } from "../effects/moments";
import { enemyCan } from "../effects/utils";
import { skillsOf } from "../skills";
import { spellsOf } from "../spells";
import { armorClass, attackBonus, damageBonus, heroInitiative, maxHp, maxMp, spellDc, statScores } from "../stats";
import type { StepResult } from "../step/types";
import type { Character, Enemy, GameState, Skill, Spell } from "../types";
import { SPAR_DEFAULTS } from "./constants";

/** The room's sparring rules with the defaults filled in; undefined where the hero can't spar. */
export function sparRules(game: GameData, room: string): (Required<Omit<RoomSpar, "enemies">> & Pick<RoomSpar, "enemies">) | undefined {
  const spar = entryOf(game.rooms, room)?.spar;
  // A made-up hero needs a class.
  const enemies = spar?.enemies?.length ? spar.enemies : undefined;
  if (!spar || (!enemies && Object.keys(game.classes).length === 0)) return undefined;
  return { ...(enemies && { enemies }), levels: spar.levels ?? SPAR_DEFAULTS.levels, onLoss: spar.onLoss ?? SPAR_DEFAULTS.onLoss, xpShare: spar.xpShare ?? SPAR_DEFAULTS.xpShare };
}


/** A skill the opponent can use as an enemy would: all of its effects are ones enemies know. */
const usableSkill = ({ effects }: Skill): boolean => effects.length > 0 && effects.every(enemyCan);

/** A spell the opponent can cast at the hero: not a reaction (a shield), not one that follows a hit, and all it does is what enemies know. */
const usableSpell = ({ reaction, afterHit, effects }: Spell): boolean =>
  !reaction && !afterHit && effects.every(enemyCan) && effects.some((effect) => isUsed(effect) && ["enemy", "enemies", "all"].includes(toOf(effect)));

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

/** One of the room's enemies, as in any fight, but only for practice: even a boss can be fled, and its fall ends no story. */
function sparEnemy(game: GameData, enemies: readonly string[], rng: Rng): Enemy {
  const { boss: _boss, final: _final, ...enemy } = createEnemy(game, pick(rng, enemies));
  return enemy;
}

/** Starts a sparring fight in the hero's room, if it has sparring: one opponent picked or made up with the rng, and the usual battle. */
export function startSpar(game: GameData, state: GameState, c: Character, rng: Rng): StepResult {
  const rules = sparRules(game, state.room);
  if (!rules) return fail(state, line("error.noSparHere", "error"));
  // A practice fight: the hero goes in rested, with full HP and MP.
  const ready = { ...c, hp: maxHp(game, c.stats, c.level), mp: maxMp(game, c.stats, c.level) };
  const enemy = rules.enemies ? sparEnemy(game, rules.enemies, rng) : sparOpponent(game, ready, state.room, rng);
  const spar: BattleSpar = { onLoss: rules.onLoss, xpShare: rules.xpShare };
  return startBattle(game, { ...state, character: ready }, ready, [enemy], rng, { intro: [msg("spar.start", { enemy: nameOf(enemy) }, "warn")], spar });
}
