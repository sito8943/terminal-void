// What a skill or a spell does to whoever it reaches, the hero or an enemy, whoever uses it: the save, the damage and the condition.

import { heal, raceOf } from "../character";
import { defend, isConditionImmune } from "../damage";
import { formatDice, rollDice } from "../dice";
import { conditionsLeft, momentOf } from "../effects/moments";
import type { Harm, Inflict, RunAway, Source } from "../effects/types";
import { effectsOf } from "../effects/utils";
import type { GameData } from "../game-data";
import { msg, nameOf } from "../messages";
import type { Rng } from "../rng";
import { heroSave } from "../stats";
import type { Condition, Dice, SaveKey } from "../types";
import { keptBy } from "./concentration";
import { bestSave, canRun, combine, conditionDefenses, conditionSave, conditionsOn, heroHas, holderName, saveEdge, withCondition, type Holder } from "./conditions";
import { extraParts, healEnemy, hurtEnemy, hurtHero, type PartRoll } from "./damage";
import { enemyPartingStrike } from "./enemyAttack";
import { inspire } from "./inspire";
import { partingStrike } from "./strikes";
import type { Advantage, Turn } from "./types";
import { rollD20, say, spend, withEffects } from "./utils";

/** Who uses a skill or a spell, and what the others must reach to save from an effect of it (`stat`: its `dcStat`). */
export interface User {
  who: Holder;
  dc: (turn: Turn, stat: string | undefined) => number;
}

/** Damage of a skill or a spell on its way: what it rolls, and who sent it. */
export interface Blow {
  source: Source;
  effect: Harm;
  power: Dice;
  user: User;
}

/** The save somebody has just made or failed against the damage of a skill or a spell. */
interface Save {
  save: SaveKey;
  dc: number;
  saved: boolean;
}

const lifeOf = (turn: Turn, who: Holder): number => (who === "hero" ? turn.character.hp : (turn.enemies[who]?.hp ?? 0));

/** The hero can get this now: they have none of its conditions, and their race is immune to none. */
export const canCurseHero = (game: GameData, turn: Turn, effect: Inflict): boolean => conditionsLeft(effect).every((one) => !heroHas(turn, one) && !heroImmune(game, turn, one));

/** The hero never gets it: their race's immunities. */
export const heroImmune = (game: GameData, turn: Turn, condition: Condition): boolean => raceOf(game, turn.character.race)?.conditionImmunities?.includes(condition) === true;

/** The race of the hero may save better against magic, with advantage and with a bonus of its own. */
function helpAgainst(game: GameData, { character }: Turn, { ref }: Source): { edge: Advantage; bonus: number } {
  const race = ref === "spell" ? raceOf(game, character.race) : undefined;
  return { edge: race?.magicResistance ? 1 : 0, bonus: race?.spellSaves ?? 0 };
}

/** The hero saves, with what helps them against this one; a die kept for it may turn it. */
function heroSaves(game: GameData, turn: Turn, save: SaveKey, dc: number, source: Source, rng: Rng) {
  const { edge: own, bonus } = helpAgainst(game, turn, source);
  // Their conditions may make it worse, or fail it (paralyzed against a DEX save).
  const edge = saveEdge(game, turn.effects.heroConditions, save);
  const d = rollD20(game, rng, combine(own, edge === "fail" ? 0 : edge));
  const rolled = { ...d, bonus: heroSave(game, turn.character, save) + bonus + (d.flat ?? 0), dc };
  const passed = edge !== "fail" && rolled.roll + rolled.bonus >= rolled.dc;
  if (passed || edge === "fail") return { turn, check: rolled, saved: passed };
  const { passed: saved, ...helped } = inspire(turn, rolled, rolled.dc, rng);
  return { ...helped, saved };
}

const rollSave = (game: GameData, turn: Turn, who: Holder, save: SaveKey, dc: number, source: Source, rng: Rng) =>
  who === "hero" ? heroSaves(game, turn, save, dc, source, rng) : conditionSave(game, turn, who, save, dc, rng);

/** `who` saves against the damage, for half or for nothing, or takes it whole. `roll`: the damage, rolled once for everyone, as in D&D. */
export function saveOrHarm(game: GameData, before: Turn, who: Holder, blow: Blow, save: SaveKey, roll: () => number, rng: Rng): Turn {
  const target = holderName(before, who);
  if (target === undefined || lifeOf(before, who) <= 0) return before;
  const { source, effect, power, user } = blow;
  const isHero = who === "hero";
  const dc = user.dc(before, effect.dcStat);
  const { turn, check, saved } = rollSave(game, before, who, save, dc, source, rng);
  const diceRoll = roll();
  if (saved && effect.onSave === "none") return say(turn, msg("battle.spell.saved", { target, ...check }, isHero ? "good" : "warn"));
  const full = Math.max(diceRoll, 0);
  const damage = saved ? Math.floor(full / 2) : full;
  const params = { target, damage, ...check, dice: formatDice(power), diceRoll };
  const said = say(turn, saved ? msg("battle.spell.half", params, isHero ? "warn" : undefined) : msg("battle.spell.burst", params, isHero ? "bad" : undefined));
  return land(game, said, who, blow, damage, rng, { share: saved ? 0.5 : 1 }, { save, dc, saved });
}

/** Damage that always lands on `who`. `attacker`: its user, as the messages name them. */
export function alwaysHit(game: GameData, before: Turn, who: Holder, blow: Blow, rng: Rng, crit = false): Turn {
  const target = holderName(before, who);
  const attacker = holderName(before, blow.user.who);
  if (target === undefined || attacker === undefined || lifeOf(before, who) <= 0) return before;
  const damage = rollDice(rng, blow.power);
  const params = { attacker, target, spell: blow.source, damage, dice: formatDice(blow.power), diceRoll: damage };
  return land(game, say(before, msg("battle.spell.hit", params, who === "hero" ? "bad" : undefined)), who, blow, damage, rng, { crit });
}

/** Takes the HP; `lost`: what the hero or the enemy really lost, for what gives a part of it back. */
function hurt(game: GameData, before: Turn, who: Holder, rolled: number, damageType: string | undefined, rng: Rng): { turn: Turn; lost: number } {
  if (who === "hero") return hurtHero(game, before, rolled, damageType);
  const enemy = before.enemies[who];
  if (!enemy) return { turn: before, lost: 0 };
  const lost = Math.min(Math.max(defend(game, enemy, rolled, damageType, conditionDefenses(game, conditionsOn(before, who))).damage, 0), enemy.hp);
  return { turn: hurtEnemy(game, before, who, rolled, rng, damageType), lost };
}

/** Damage already rolled and said lands on `who`, with its extra parts rolled as `parts` say; then what the source does when it hits. */
export function land(game: GameData, before: Turn, who: Holder, { source, effect: { damageType, extraDamage }, user }: Blow, rolled: number, rng: Rng, parts: PartRoll = {}, save?: Save): Turn {
  const struck = hurt(game, before, who, rolled, damageType, rng);
  const turn = extraParts(game, struck.turn, who, extraDamage, rng, parts);
  const isFoe = (who === "hero") !== (user.who === "hero");
  return effectsOf(game, source).filter((effect) => momentOf(effect) === "hit").reduce((now, effect) => {
    // Nobody lives off the damage they do to their own side.
    if (effect.do === "heal" && effect.when === "hit") return isFoe ? drain(game, now, user.who, struck.lost * effect.share) : now;
    // Nor does anybody run from their own side.
    if (effect.do === "runAway") return isFoe && !save?.saved ? driveAway(game, now, who, source, effect, user, rng) : now;
    return effect.do === "condition" && lifeOf(now, who) > 0 && !save?.saved ? curse(game, now, who, source, effect, user, rng, save) : now;
  }, turn);
}

/** Who did the damage gets back a part of it. */
function drain(game: GameData, turn: Turn, who: Holder, amount: number): Turn {
  if (who === "hero") {
    const character = heal(game, turn.character, Math.floor(amount));
    const hp = character.hp - turn.character.hp;
    return hp > 0 ? say({ ...turn, character }, msg("battle.spell.drain", { hero: character.name, hp }, "good")) : turn;
  }
  const enemy = turn.enemies[who];
  const { turn: healed, hp } = healEnemy(game, turn, who, amount);
  return enemy && hp > 0 ? say(healed, msg("battle.spell.drain", { hero: nameOf(enemy), hp }, "bad")) : turn;
}

const isImmune = (game: GameData, turn: Turn, who: Holder, condition: Condition): boolean => {
  if (who === "hero") return heroImmune(game, turn, condition);
  const enemy = turn.enemies[who];
  return enemy !== undefined && isConditionImmune(game, enemy, condition);
};

/** `who` gets a condition, unless they save. `after`: they failed this save against the damage, which ends the condition too. */
export function curse(game: GameData, before: Turn, who: Holder, source: Source, effect: Inflict, user: User, rng: Rng, after?: Save): Turn {
  const target = holderName(before, who);
  const hero = holderName(before, user.who);
  const { condition, becomes, save, dcStat } = effect;
  const left = conditionsLeft(effect);
  if (target === undefined || hero === undefined || lifeOf(before, who) <= 0 || left.some((one) => isImmune(game, before, who, one))) return before;
  const isHero = who === "hero";
  const has = conditionsOn(before, who).some((one) => left.includes(one));
  // What the hero keeps up ends with the spell.
  const kept = { ...(becomes !== undefined && { becomes }), ...(user.who === "hero" && keptBy(game, source)) };
  if (save === undefined) {
    if (isHero && has) return before;
    return say(withCondition(before, who, condition, true, { ...(after && { save: after.save, dc: after.dc }), turns: 0, ...kept }), msg("battle.condition.start", { target, condition }, isHero ? "bad" : "good"));
  }
  const best = has ? undefined : bestSave(game, before, who, save);
  if (best === undefined) return before;
  const dc = user.dc(before, dcStat);
  const { turn, check, saved } = rollSave(game, before, who, best, dc, source, rng);
  // A skill says what happened to its target; a spell, that it took hold.
  const isSpell = source.ref === "spell";
  if (saved) return say(turn, msg(isSpell ? "battle.spell.resist" : "battle.condition.resist", { target, condition, ...check }, isHero ? "good" : "warn"));
  // The same save, against the same DC, ends it.
  const tone = isHero ? "bad" : "good";
  return say(withCondition(turn, who, condition, true, { save: best, dc, turns: 0, ...kept }), isSpell ? msg("battle.spell.condition", { hero, target, condition, ...check }, tone) : msg("battle.condition.gain", { target, condition, ...check }, tone));
}

/** `who` runs from the user, unless they save or can't, and the user strikes at them as they go. */
export function driveAway(game: GameData, before: Turn, who: Holder, source: Source, { save, dcStat }: RunAway, user: User, rng: Rng): Turn {
  const target = holderName(before, who);
  const from = holderName(before, user.who);
  if (target === undefined || from === undefined || lifeOf(before, who) <= 0 || !canRun(game, before, who)) return before;
  const isHero = who === "hero";
  const best = save === undefined ? undefined : bestSave(game, before, who, save);
  const rolled = best === undefined ? undefined : rollSave(game, before, who, best, user.dc(before, dcStat), source, rng);
  if (rolled?.saved) return say(rolled.turn, msg("battle.runAway.saved", { target, ...rolled.check }, isHero ? "good" : "warn"));
  const said = say(rolled?.turn ?? before, msg("battle.runAway", { target, from, ...rolled?.check }, isHero ? "bad" : "good"));
  // Running takes the reaction of who runs.
  const gone = isHero ? spend(said, { reaction: false }) : withEffects(said, { ran: [...(said.effects.ran ?? []), who] });
  if (isHero) return user.who === "hero" ? gone : enemyPartingStrike(game, gone, user.who, rng);
  return user.who === "hero" ? partingStrike(game, gone, who, rng) : gone;
}
