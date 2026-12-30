import { raceOf } from "../character";
import { enemyUser } from "../effects/utils";
import type { GameData } from "../game-data";
import { msg, nameOf } from "../messages";
import type { Rng } from "../rng";
import { enemySave, heroModifier, heroSave, proficiency } from "../stats";
import type { Character, Condition, ConditionHit, ConditionStats, Defenses, Edge, Enemy, Name, SaveKey } from "../types";
import { BUILT_IN_CONDITIONS } from "./constants";
import { inspire } from "./inspire";
import type { Advantage, ConditionSave, Turn } from "./types";
import { rollD20, say, withEffects } from "./utils";

/** D&D's base of a DC worked out from a stat: 8 + its modifier + proficiency. */
const DC_BASE = 8;

/** The game's conditions, or the two this engine always had. */
export const conditionsOf = (game: GameData): Readonly<Record<string, ConditionStats>> => game.conditions ?? BUILT_IN_CONDITIONS;

/** What this condition does; one the game doesn't have does nothing. */
export const conditionOf = (game: GameData, id: Condition): ConditionStats => conditionsOf(game)[id] ?? { id };

/** Whether any of these conditions does this. */
const anyOf = (game: GameData, list: readonly Condition[], does: (one: ConditionStats) => boolean | undefined): boolean => list.some((id) => does(conditionOf(game, id)) === true);

const edgeOf = (edge?: Edge): Advantage => (edge === "advantage" ? 1 : edge === "disadvantage" ? -1 : 0);

/** Advantage and disadvantage together cancel, as in D&D. */
export function combine(...all: Advantage[]): Advantage {
  const up = all.includes(1);
  const down = all.includes(-1);
  if (up === down) return 0;
  return up ? 1 : -1;
}

export const heroHas = (turn: Turn, condition: Condition): boolean => turn.effects.heroConditions.includes(condition);

export const enemyHas = (turn: Turn, index: number, condition: Condition): boolean => (turn.effects.conditions[index] ?? []).includes(condition);

/** What conditions do to one attack: the attacker's own (`ownAttacks`), and the target's (`attacksAgainst`, which may differ up close and from afar). */
export const conditionAdvantage = (game: GameData, attacker: readonly Condition[], target: readonly Condition[], ranged: boolean): Advantage =>
  combine(
    ...attacker.map((id) => edgeOf(conditionOf(game, id).ownAttacks)),
    ...target.map((id) => {
      const against = conditionOf(game, id).attacksAgainst;
      return edgeOf(typeof against === "object" ? against[ranged ? "ranged" : "melee"] : against);
    }),
  );

/** Up close, a hit on one with `meleeCrits` (paralyzed) is critical. */
export const isHeldUpClose = (game: GameData, target: readonly Condition[], ranged: boolean): boolean => !ranged && anyOf(game, target, (one) => one.meleeCrits);

/** What the hero's conditions add to their weapon attack rolls: the modifier of each `attackStat`, 1 at least. */
export const conditionAttack = (game: GameData, turn: Turn): number =>
  turn.effects.heroConditions.reduce((sum, id) => {
    const { attackStat } = conditionOf(game, id);
    return attackStat === undefined ? sum : sum + Math.max(heroModifier(game, turn.character, attackStat), 1);
  }, 0);

/** What the hero's conditions do to their spells that roll to attack. */
export const spellEdge = (game: GameData, list: readonly Condition[]): Advantage => combine(...list.map((id) => edgeOf(conditionOf(game, id).spellAttacks)));

/** What the hero's conditions add to the save against their spells. */
export const conditionSpellDc = (game: GameData, list: readonly Condition[]): number => list.reduce((sum, id) => sum + (conditionOf(game, id).spellDc ?? 0), 0);

/** What its conditions add to the damage of its attacks. */
export const conditionDamage = (game: GameData, list: readonly Condition[]): number => list.reduce((sum, id) => sum + (conditionOf(game, id).damageBonus ?? 0), 0);

/** The defenses its conditions give while they last. */
export const conditionDefenses = (game: GameData, list: readonly Condition[]): Defenses[] =>
  list.flatMap((id) => {
    const { resists } = conditionOf(game, id);
    return resists === undefined ? [] : [{ resists }];
  });

/** A condition that only betters its own attacks, until its next turn (Reckless Attack): with no attack left, it is all cost. */
export const isForAttacksNow = (game: GameData, id: Condition): boolean => {
  const { ownAttacks, ends } = conditionOf(game, id);
  return ownAttacks === "advantage" && ends?.includes("ownTurn") === true;
};

/** It loses its turns. */
export const skipsTurn = (game: GameData, list: readonly Condition[]): boolean => anyOf(game, list, (one) => one.skipsTurn);

export const cantAttack = (game: GameData, list: readonly Condition[]): Condition | undefined => list.find((id) => conditionOf(game, id).cantAttack === true);

export const cantFlee = (game: GameData, list: readonly Condition[]): Condition | undefined => list.find((id) => conditionOf(game, id).cantFlee === true);

/** Its checks: worse with a condition that says so. */
export const checkEdge = (game: GameData, list: readonly Condition[]): Advantage => (anyOf(game, list, (one) => one.checks === "disadvantage") ? -1 : 0);

/** Its save of this stat: failed without a roll, or worse. */
export const saveEdge = (game: GameData, list: readonly Condition[], save: SaveKey): "fail" | Advantage => {
  if (anyOf(game, list, (one) => one.saves?.[save] === "fail")) return "fail";
  return anyOf(game, list, (one) => one.saves?.[save] === "disadvantage") ? -1 : 0;
};

/** A hero who loses their turns, or has a condition that says so, takes no reactions. */
export const canReact = (game: GameData, turn: Turn): boolean =>
  turn.effects.reactions && turn.budget.reaction && !anyOf(game, turn.effects.heroConditions, (one) => one.skipsTurn === true || one.noReactions === true);

/** It can move and still has its reaction, which running away takes. The hero has no say in it: their reactions may be off. */
export function canRun(game: GameData, turn: Pick<Turn, "character" | "budget" | "effects" | "enemies">, who: Holder): boolean {
  const hasReaction = who === "hero" ? turn.budget.reaction : !turn.effects.ran?.includes(who);
  return hasReaction && !anyOf(game, conditionsOn(turn, who), (one) => one.skipsTurn === true || one.noReactions === true || one.cantFlee === true);
}

/** Who has a condition: the hero, or the enemy at that position. */
export type Holder = "hero" | number;

export const conditionsOn = (turn: Pick<Turn, "effects">, who: Holder): readonly Condition[] => (who === "hero" ? turn.effects.heroConditions : (turn.effects.conditions[who] ?? []));

export const lastingOn = (turn: Turn, who: Holder): Readonly<Partial<Record<Condition, ConditionSave>>> => (who === "hero" ? turn.effects.heroSaves : (turn.effects.enemySaves[who] ?? {}));

export const holderName = (turn: Turn, who: Holder): Name | undefined => {
  if (who === "hero") return turn.character.name;
  const enemy = turn.enemies[who];
  return enemy && nameOf(enemy);
};

/** Puts the condition on, or takes it off, with how long it has lasted and the save that ends it. */
export function withCondition(turn: Turn, who: Holder, condition: Condition, on: boolean, lasting?: ConditionSave): Turn {
  const rest = conditionsOn(turn, who).filter((c) => c !== condition);
  const { [condition]: _, ...saves } = lastingOn(turn, who);
  const conditions = on ? [...rest, condition] : rest;
  const kept = on && lasting ? { ...saves, [condition]: lasting } : saves;
  if (who === "hero") return withEffects(turn, { heroConditions: conditions, heroSaves: kept });
  return withEffects(turn, { conditions: { ...turn.effects.conditions, [who]: conditions }, enemySaves: { ...turn.effects.enemySaves, [who]: kept } });
}

/** A save of the hero or an enemy against a condition: the conditions it has make it worse, or fail it. */
function saveAgainst(game: GameData, list: readonly Condition[], save: SaveKey, bonus: number, dc: number, rng: Rng) {
  const edge = saveEdge(game, list, save);
  const d = rollD20(game, rng, edge === "fail" ? 0 : edge);
  const { roll, flat = 0, advantage, other, others } = d;
  const check = { roll, bonus: bonus + flat, dc, ...(advantage !== 0 && { advantage, other, ...(others !== undefined && { others }) }) };
  return { check, saved: edge !== "fail" && check.roll + check.bonus >= dc, hopeless: edge === "fail" };
}

/** The save of the hero or an enemy, by stat. */
export const saveBonus = (game: GameData, turn: Turn, who: Holder, save: SaveKey): number => {
  if (who === "hero") return heroSave(game, turn.character, save);
  const enemy = turn.enemies[who];
  return enemy ? enemySave(game, enemy, save) : 0;
};

/** Rolls the save that keeps a condition away (or ends it): with what its conditions do to it, and the die the hero may keep for it. */
export function conditionSave(game: GameData, turn: Turn, who: Holder, save: SaveKey, dc: number, rng: Rng) {
  const { check, saved, hopeless } = saveAgainst(game, conditionsOn(turn, who), save, saveBonus(game, turn, who, save), dc, rng);
  if (who !== "hero" || saved || hopeless) return { turn, check, saved };
  const helped = inspire(turn, check, dc, rng);
  return { turn: helped.turn, check: helped.check, saved: helped.passed };
}

/** Of the saves an effect lets its target choose from, the one they are best at (D&D 2024's Shove: STR or DEX). */
export function bestSave(game: GameData, turn: Turn, who: Holder, saves: SaveKey | readonly SaveKey[]): SaveKey | undefined {
  const all = [saves].flat();
  return all.reduce((best, key) => (saveBonus(game, turn, who, key) > saveBonus(game, turn, who, best) ? key : best), all[0]!);
}

/** A hit that may leave a condition on the hero (the wolf's Bite): they save against it. */
export function hitHero(game: GameData, turn: Turn, { condition, save, dc }: ConditionHit, rng: Rng): Turn {
  const c = turn.character;
  const immune = raceOf(game, c.race)?.conditionImmunities ?? [];
  if (c.hp <= 0 || heroHas(turn, condition) || immune.includes(condition)) return turn;
  const { turn: rolled, check, saved } = conditionSave(game, turn, "hero", save, dc, rng);
  const params = { target: c.name, condition, ...check };
  if (saved) return say(rolled, msg("battle.condition.resist", params, "good"));
  return say(withCondition(rolled, "hero", condition, true, { save, dc, turns: 0 }), msg("battle.condition.gain", params, "bad"));
}

/** The hero or an enemy gives itself a condition (Rage): no save, and no use if it has it. */
export function gainCondition(turn: Turn, who: Holder, condition: Condition, lasting: ConditionSave = { turns: 0 }): Turn {
  const target = holderName(turn, who);
  if (target === undefined || conditionsOn(turn, who).includes(condition)) return turn;
  return say(withCondition(turn, who, condition, true, lasting), msg("battle.condition.start", { target, condition }, who === "hero" ? "good" : "bad"));
}

/** At the start of a battle, the surprised side gets the condition of `rules.surprised`, if the game has one. No save; immunities count. */
export function surprise(game: GameData, turn: Turn, side: "hero" | "enemies" | undefined): Turn {
  const { surprised: condition } = game.rules;
  if (condition === undefined || side === undefined) return turn;
  const give = (t: Turn, who: Holder, immune: readonly Condition[] = []): Turn => {
    const target = holderName(t, who);
    if (target === undefined || immune.includes(condition)) return t;
    return say(withCondition(t, who, condition, true, { turns: 0 }), msg("battle.condition.start", { target, condition }, who === "hero" ? "bad" : "good"));
  };
  if (side === "hero") return give(turn, "hero", raceOf(game, turn.character.race)?.conditionImmunities);
  return turn.enemies.reduce((t, enemy, index) => give(t, index, enemy.conditionImmunities), turn);
}

/** Conditions that end when their creature is hurt (sleep) end now. */
export function endByDamage(game: GameData, turn: Turn, who: Holder): Turn {
  const name = holderName(turn, who);
  const lasting = lastingOn(turn, who);
  // One on its way to another ends with what ends that one.
  const ending = conditionsOn(turn, who).filter((id) => [id, lasting[id]?.becomes].some((one) => one !== undefined && conditionOf(game, one).ends?.includes("damage")));
  if (name === undefined) return turn;
  return ending.reduce((t, condition) => say(withCondition(t, who, condition, false), msg("battle.condition.end", { target: name, condition }, who === "hero" ? "good" : undefined)), turn);
}

/** Conditions that last until the next attack roll against their creature (D&D's Guiding Bolt) are over: it has been made. */
export const endByAttack = (game: GameData, turn: Turn, who: Holder): Turn =>
  conditionsOn(turn, who).filter((id) => conditionOf(game, id).ends?.includes("attacked")).reduce((t, id) => withCondition(t, who, id, false), turn);

/** The enemy at `index` saves against a condition the hero's blow leaves; nothing if it is down, has it or never gets it. */
export function hitEnemy(game: GameData, turn: Turn, index: number, { condition, save, dc }: ConditionHit, rng: Rng): Turn {
  const enemy = turn.enemies[index];
  if (!enemy || enemy.hp <= 0 || enemy.conditionImmunities?.includes(condition) || enemyHas(turn, index, condition)) return turn;
  const { check, saved } = conditionSave(game, turn, index, save, dc, rng);
  const params = { target: nameOf(enemy), condition, ...check };
  if (saved) return say(turn, msg("battle.condition.resist", params, "warn"));
  return say(withCondition(turn, index, condition, true, { save, dc, turns: 0 }), msg("battle.condition.gain", params, "good"));
}

/** What others must reach to save from a skill of the hero (D&D: 8 + the stat's modifier + proficiency). */
export const skillDc = (game: GameData, c: Character, stat: string): number => DC_BASE + heroModifier(game, c, stat) + proficiency(game, c.level);

/** The same for a skill of an enemy, with the proficiency of its level. */
export const enemySkillDc = (game: GameData, enemy: Enemy, stat: string): number => {
  const { level, modifier } = enemyUser(enemy);
  return DC_BASE + modifier(stat) + proficiency(game, level);
};
