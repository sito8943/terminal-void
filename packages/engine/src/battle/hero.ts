// What the hero does: weapon attacks, class features and spells. Costs are paid here; battle.ts checks them first.

import { heal } from "../character";
import { hasCheck, rollCheck } from "../checks";
import { defend, isConditionImmune } from "../damage";
import { critDice, formatDice, rollDice } from "../dice";
import { lookup, type GameData } from "../game-data";
import { msg, nameOf, ref } from "../messages";
import type { Rng } from "../rng";
import type { EffectOf, KnownEffect } from "../skills/types";
import { attacksPerAction, critRoll, effectDice, knownEffects, wasted } from "../skills/utils";
import { spellCondition, spellDice, spellsOf } from "../spells/utils";
import { attackBonus, damageBonus, spellAttack, spellDc, statModifier, statScore } from "../stats";
import type { DamageCondition, SkillEffect } from "../types";
import { canReact, checkEdge, combine, conditionAdvantage, conditionDamage, conditionDefenses, conditionSave, gainCondition, heroHas, isHeldUpClose, shove, withCondition } from "./conditions";
import { DAMAGE_PRIORITY } from "./constants";
import { extraParts, hurtEnemy, type PartRoll } from "./damage";
import type { Advantage, Strike, Targets, Turn } from "./types";
import { alive, firstAlive, isStanding, rollAttack, say, spend, withEffects } from "./utils";

/** The hero attacks better from hiding, or after aiming; worse one that hides. (A sleeping one: its conditions.) */
const heroAdvantage = ({ effects }: Turn, index: number): Advantage => combine(effects.hidden || effects.aiming ? 1 : 0, effects.enemyHidden[index] ? -1 : 0);

/** Before attacking a hidden enemy, the hero looks for it: their spot check against its hide roll. Finding it ends its hiding. */
function seek(game: GameData, turn: Turn, index: number, rng: Rng): Turn {
  const total = turn.effects.enemyHidden[index] ?? 0;
  const enemy = turn.enemies[index];
  if (total <= 0 || !enemy || !hasCheck(game, "spot")) return turn;
  const { success, ...check } = rollCheck(game, turn.character, "spot", rng, [], total, checkEdge(game, turn.effects.heroConditions));
  if (!success) return turn;
  return say(withEffects(turn, { enemyHidden: { ...turn.effects.enemyHidden, [index]: 0 } }), msg("battle.foundEnemy", { enemy: nameOf(enemy), ...check }, "good"));
}

/** An attack roll gives away a hidden hero and uses up the aim. */
const revealed = (turn: Turn): Turn => withEffects(turn, { hidden: false, aiming: false });

/** Damage a skill adds to a hit; `crit` rolls its dice twice too. */
function extraDamage(game: GameData, turn: Turn, { key, effect }: KnownEffect<"extraDamage">, { index, crit, damageType }: Strike, rng: Rng): Turn {
  const power = effectDice(effect, turn.character.level);
  const enemy = turn.enemies[index];
  if (!enemy || enemy.hp <= 0 || !power) return turn;
  const dice = crit ? critDice(power) : power;
  const damage = rollDice(rng, dice);
  const params = { skill: ref("skill", key), target: nameOf(enemy), damage, dice: formatDice(dice), diceRoll: damage };
  return hurtEnemy(game, say(turn, msg("battle.skill.extra", params)), index, damage, rng, effect.damageType ?? damageType);
}

/** Whether the condition of extra damage holds for this hit. */
function applies(turn: Turn, { index, advantage, wounded }: Strike, when: DamageCondition): boolean {
  switch (when) {
    case "marked":
      return turn.effects.marked === index;
    case "advantage":
      return advantage > 0;
    case "wounded":
      return wounded;
  }
}

/** Everything that lands on top of a hit, in the order of DAMAGE_PRIORITY; only one of the once-per-turn ones. */
function extraDamages(game: GameData, before: Turn, strike: Strike, rng: Rng): Turn {
  const extras = knownEffects(game, before.character, "extraDamage")
    .filter(({ effect }) => (!strike.spell || effect.spells) && applies(before, strike, effect.when) && (effect.while === undefined || heroHas(before, effect.while)))
    .toSorted((a, b) => DAMAGE_PRIORITY.indexOf(a.effect.when) - DAMAGE_PRIORITY.indexOf(b.effect.when));
  const always = extras.filter(({ effect }) => !effect.oncePerTurn);
  const turn = always.reduce((t, extra) => extraDamage(game, t, extra, strike, rng), before);
  const once = extras.find(({ effect }) => effect.oncePerTurn);
  if (!once || !turn.budget.extra || !isStanding(turn.enemies, strike.index)) return turn;
  return extraDamage(game, spend(turn, { extra: false }), once, strike, rng);
}

/** A weapon attack that missed: a skill like Graze still does some damage. */
function graze(game: GameData, turn: Turn, index: number, rng: Rng): Turn {
  const { character: c, enemies } = turn;
  const enemy = enemies[index];
  const skill = knownEffects(game, c, "missDamage")[0];
  const damage = skill ? statModifier(statScore(game, c, skill.effect.stat)) : 0;
  if (!enemy || !skill || damage <= 0) return turn;
  const params = { skill: ref("skill", skill.key), hero: c.name, target: nameOf(enemy), damage };
  return hurtEnemy(game, say(turn, msg("battle.skill.graze", params)), index, damage, rng, c.weapon.damageType);
}

/** One weapon attack on the enemy at `index`, already paid for: seeks it if hidden, rolls, and adds the skills' damage. */
function weaponStrike(game: GameData, start: Turn, index: number, rng: Rng): Turn {
  const enemy = start.enemies[index];
  if (!enemy) return start;
  const before = seek(game, start, index, rng);
  const { character: c } = before;
  const ranged = c.weapon.ranged === true;
  const targetConditions = before.effects.conditions[index] ?? [];
  const advantage = combine(heroAdvantage(before, index), conditionAdvantage(game, before.effects.heroConditions, targetConditions, ranged));
  const rolled = rollAttack(game, rng, attackBonus(game, c), enemy.ac, critRoll(game, c), advantage);
  const { check } = rolled;
  // Up close, any hit on a paralyzed one is critical.
  const result = rolled.result === "hit" && isHeldUpClose(game, targetConditions, ranged) ? "crit" : rolled.result;
  const names = { attacker: c.name, target: nameOf(enemy) };
  let turn = revealed(before);
  if (result === "miss") return graze(game, say(turn, msg("battle.miss", { ...names, ...check }, "warn")), index, rng);

  const crit = result === "crit";
  const dice = crit ? critDice(c.weapon.damage) : c.weapon.damage;
  const diceRoll = rollDice(rng, dice);
  const plus = damageBonus(game, c) + conditionDamage(game, before.effects.heroConditions);
  const params = { ...names, damage: diceRoll + plus, plus, ...check, dice: formatDice(dice), diceRoll };
  turn = say(turn, crit ? msg("battle.crit", params, "warn") : msg("battle.hit", params));
  turn = extraParts(game, hurtEnemy(game, turn, index, params.damage, rng, c.weapon.damageType), index, c.weapon.extraDamage, rng, { crit });
  return extraDamages(game, turn, { index, crit, advantage, wounded: enemy.hp < enemy.maxHp, damageType: c.weapon.damageType }, rng);
}

/** Once per turn, a skill like Horde Breaker attacks the first other enemy standing too, for free. */
function secondStrike(game: GameData, turn: Turn, index: number, rng: Rng): Turn {
  const skill = knownEffects(game, turn.character, "secondTarget")[0];
  const other = turn.enemies.findIndex((_, i) => i !== index && isStanding(turn.enemies, i));
  if (!skill || !turn.budget.second || other < 0 || turn.character.hp <= 0) return turn;
  const target = nameOf(turn.enemies[other]!);
  const said = say(spend(turn, { second: false }), msg("battle.skill.second", { skill: ref("skill", skill.key), hero: turn.character.name, target }, "good"));
  return weaponStrike(game, said, other, rng);
}

/** One weapon attack on the enemy at `index`, spending one of the attack action's attacks (or starting one). */
export function heroAttack(game: GameData, start: Turn, index: number, rng: Rng): Turn {
  if (!start.enemies[index]) return start;
  const { budget, character: c } = start;
  const paid = budget.attacks > 0 ? { attacks: budget.attacks - 1 } : { actions: budget.actions - 1, attacks: attacksPerAction(game, c) - 1 };
  return secondStrike(game, weaponStrike(game, spend(start, paid), index, rng), index, rng);
}

/** The hero pays a skill or a spell with HP (skillError and spellError made sure they have more). */
function payHp(turn: Turn, hp: number | undefined): Turn {
  if (!hp) return turn;
  const character = { ...turn.character, hp: turn.character.hp - hp };
  return say({ ...turn, character }, msg("battle.paysHp", { hero: character.name, hp }, "warn"));
}

/** A block the player uses (passive ones work by themselves). */
function useEffect(game: GameData, turn: Turn, key: string, effect: SkillEffect, index: number, rng: Rng): Turn {
  const hero = turn.character.name;
  switch (effect.do) {
    case "heal":
      return healSkill(game, turn, key, effect, rng);
    case "extraActions":
      return say(spend(turn, { actions: turn.budget.actions + effect.count }), msg("battle.skill.surge", { hero }, "good"));
    case "moreAttacks":
      return say(spend(turn, { attacks: turn.budget.attacks + effect.count }), msg("battle.skill.attacks", { hero, skill: ref("skill", key), count: effect.count }, "good"));
    case "markEnemy": {
      const enemy = turn.enemies[index];
      return enemy ? say(withEffects(turn, { marked: index }), msg("battle.skill.mark", { hero, target: nameOf(enemy) }, "good")) : turn;
    }
    case "conceal":
      return conceal(game, turn, effect, rng);
    case "shove":
      return shove(game, turn, effect, index, rng);
    case "gainCondition":
      return gainCondition(turn, "hero", effect);
    case "aim":
      return say(withEffects(turn, { aiming: true }), msg("battle.skill.aim", { hero }, "good"));
    default:
      return turn;
  }
}

function healSkill(game: GameData, turn: Turn, key: string, effect: EffectOf<"heal">, rng: Rng): Turn {
  const c = turn.character;
  const power = effectDice(effect, c.level);
  if (!power) return turn;
  const diceRoll = rollDice(rng, power);
  const character = heal(game, c, diceRoll);
  const params = { hero: c.name, skill: ref("skill", key), hp: character.hp - c.hp, dice: formatDice(power), diceRoll };
  return say({ ...turn, character }, msg("battle.skill.heal", params, "good"));
}

function conceal(game: GameData, turn: Turn, effect: EffectOf<"conceal">, rng: Rng): Turn {
  if (!hasCheck(game, effect.check)) return turn;
  const hero = turn.character.name;
  const { success, ...check } = rollCheck(game, turn.character, effect.check, rng, alive(turn.enemies), effect.target, checkEdge(game, turn.effects.heroConditions));
  if (!success) return say(turn, msg("battle.skill.hideFail", { hero, ...check }, "warn"));
  return say(withEffects(turn, { hidden: true, hideTotal: check.roll + check.bonus }), msg("battle.skill.hide", { hero, ...check }, "good"));
}

/** Uses a feature the hero can use (see skillError): pays its cost and counts the use. */
export function heroSkill(game: GameData, before: Turn, key: string, index: number, rng: Rng): Turn {
  const used = { ...before.effects.used, [key]: (before.effects.used[key] ?? 0) + 1 };
  const { cost, effects, hp } = lookup(game, "skills", key);
  const costs = { bonus: { bonus: false }, action: { actions: before.budget.actions - 1 } };
  const paid = payHp(spend(withEffects(before, { used }), cost === "bonus" || cost === "action" ? costs[cost] : {}), hp);
  // A block that would do nothing now (healing at full HP) stays out; skillError refuses the skill if they all would.
  const useful = effects.filter((effect) => !wasted(game, before.character, before, effect, index));
  return useful.reduce((turn, effect) => useEffect(game, turn, key, effect, index, rng), paid);
}

/**
 * Damage of a spell to the enemy at `index`, once it is rolled, with its damage type, then its extra damage rolled as `parts` say.
 * Drains heal the hero from what the enemy really lost to the spell's own type.
 */
function spellDamage(game: GameData, turn: Turn, key: string, index: number, rolled: number, rng: Rng, parts: PartRoll = {}): Turn {
  const { damageType, drain, extraDamage: extra } = lookup(game, "spells", key);
  const enemy = turn.enemies[index];
  if (!enemy) return turn;
  const hurt = hurtEnemy(game, turn, index, rolled, rng, damageType);
  const next = extraParts(game, hurt, index, extra, rng, parts);
  if (!drain) return next;
  const dealt = Math.min(Math.max(defend(game, enemy, rolled, damageType, conditionDefenses(game, turn.effects.conditions[index] ?? [])).damage, 0), enemy.hp);
  const character = heal(game, next.character, Math.floor(dealt * drain));
  const hp = character.hp - next.character.hp;
  return hp > 0 ? say({ ...next, character }, msg("battle.spell.drain", { hero: character.name, hp }, "good")) : next;
}

/** One hit of a spell that rolls to attack, or that always hits. */
function spellHit(game: GameData, before: Turn, key: string, index: number, rng: Rng): Turn {
  const c = before.character;
  const enemy = before.enemies[index];
  const power = spellDice(game, c, key);
  if (!enemy || !power) return before;
  const names = { attacker: c.name, target: nameOf(enemy), spell: ref("spell", key) };
  if (lookup(game, "spells", key).roll === "none") {
    const damage = rollDice(rng, power);
    return spellDamage(game, say(before, msg("battle.spell.hit", { ...names, damage, dice: formatDice(power), diceRoll: damage })), key, index, damage, rng);
  }
  const sought = seek(game, before, index, rng);
  const conditions = conditionAdvantage(game, sought.effects.heroConditions, sought.effects.conditions[index] ?? [], true);
  const advantage = combine(heroAdvantage(sought, index), conditions);
  const { check, result } = rollAttack(game, rng, spellAttack(game, c), enemy.ac, undefined, advantage);
  const turn = revealed(sought);
  if (result === "miss") return say(turn, msg("battle.spell.miss", { ...names, ...check }, "warn"));
  const crit = result === "crit";
  const dice = crit ? critDice(power) : power;
  const damage = rollDice(rng, dice);
  const params = { ...names, damage, ...check, dice: formatDice(dice), diceRoll: damage };
  const hurt = spellDamage(game, say(turn, msg("battle.spell.strike", params, crit ? "warn" : "info")), key, index, damage, rng, { crit });
  const { damageType } = lookup(game, "spells", key);
  return extraDamages(game, hurt, { index, crit, advantage, wounded: enemy.hp < enemy.maxHp, spell: true, damageType }, rng);
}

/** A spell that heals its caster. */
function healSpell(game: GameData, turn: Turn, key: string, rng: Rng): Turn {
  const c = turn.character;
  const power = spellDice(game, c, key);
  if (!power) return turn;
  const diceRoll = rollDice(rng, power);
  const character = heal(game, c, diceRoll);
  const params = { hero: c.name, spell: ref("spell", key), hp: character.hp - c.hp, dice: formatDice(power), diceRoll };
  return say({ ...turn, character }, msg("battle.spell.heal", params, "good"));
}

/** Pays the action (or the bonus action) and the MP and casts a spell the hero can cast (see spellError). Only spells with several hits use more than one target. */
export function heroSpell(game: GameData, before: Turn, key: string, targets: Targets, rng: Rng): Turn {
  const { cost, hp, bonusAction } = lookup(game, "spells", key);
  const paid = spend(payMp(before, cost), bonusAction ? { bonus: false } : { actions: before.budget.actions - 1 });
  return castSpell(game, payHp(paid, hp), key, targets, rng);
}

/** An enemy has just hurt the hero: the first reaction spell with damage they know and can pay goes at it by itself (D&D's Hellish Rebuke). */
export function heroAnswer(game: GameData, before: Turn, index: number, rng: Rng): Turn {
  const c = before.character;
  if (c.hp <= 0 || !isStanding(before.enemies, index) || !canReact(game, before)) return before;
  const key = spellsOf(game, c).find((id) => {
    const { reaction, shield, power, cost, hp = 0 } = lookup(game, "spells", id);
    return reaction && !shield && power !== undefined && c.mp >= cost && c.hp > hp;
  });
  if (key === undefined) return before;
  const { cost, hp } = lookup(game, "spells", key);
  const said = say(spend(payMp(before, cost), { reaction: false }), msg("battle.spell.answer", { hero: c.name, spell: ref("spell", key), cost }, "good"));
  return castSpell(game, payHp(said, hp), key, [index], rng, true);
}

const payMp = (turn: Turn, mp: number): Turn => ({ ...turn, character: { ...turn.character, mp: turn.character.mp - mp } });

/** What a spell already paid for does. `announced`: a line has already said who casts it. */
function castSpell(game: GameData, paid: Turn, key: string, targets: Targets, rng: Rng, announced = false): Turn {
  const [index] = targets;
  const spell = lookup(game, "spells", key);
  const { roll, hits = 1, maxTargets, target, heals } = spell;
  const condition = spellCondition(spell);
  let turn = paid;
  const c = turn.character;
  if (heals) return healSpell(game, turn, key, rng);

  if (roll === "attack" || roll === "none") {
    for (let n = 0; n < hits && alive(turn.enemies).length > 0; n++) {
      const aimed = targets[Math.min(n, targets.length - 1)] ?? index;
      turn = spellHit(game, turn, key, isStanding(turn.enemies, aimed) ? aimed : firstAlive(turn.enemies), rng);
    }
    return turn;
  }

  const save = (i: number) => conditionSave(game, turn, i, roll, spellDc(game, c), rng);
  const standing = turn.enemies.flatMap((e, i) => (e.hp > 0 ? [i] : []));
  const aimed = target === "enemy" ? [index] : standing.slice(0, maxTargets);
  if (condition) {
    const dc = spellDc(game, c);
    for (const i of aimed) {
      const enemy = turn.enemies[i];
      if (!enemy || isConditionImmune(game, enemy, condition) || (turn.effects.conditions[i] ?? []).includes(condition)) continue;
      const { check, saved } = save(i);
      turn = saved
        ? say(turn, msg("battle.spell.resist", { target: nameOf(enemy), condition, ...check }, "warn"))
        : say(withCondition(turn, i, condition, true, { save: roll, dc, turns: 0 }), msg("battle.spell.condition", { hero: c.name, target: nameOf(enemy), condition, ...check }, "good"));
    }
    return turn;
  }
  const power = spellDice(game, c, key);
  if (!power) return turn;

  // The damage is rolled once for everyone, as in D&D.
  const diceRoll = rollDice(rng, power);
  if (!announced) turn = say(turn, msg("battle.spell.cast", { hero: c.name, spell: ref("spell", key) }));
  for (const i of aimed) {
    const enemy = turn.enemies[i];
    if (!enemy) continue;
    const { check, saved } = save(i);
    const damage = saved ? Math.floor(diceRoll / 2) : diceRoll;
    const params = { target: nameOf(enemy), damage, ...check, dice: formatDice(power), diceRoll };
    turn = spellDamage(game, say(turn, saved ? msg("battle.spell.half", params) : msg("battle.spell.burst", params)), key, i, damage, rng, { share: saved ? 0.5 : 1 });
  }
  return turn;
}
