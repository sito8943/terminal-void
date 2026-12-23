// What the hero does: weapon attacks, class features and spells. Costs are paid here; battle.ts checks them first.

import { heal } from "../character";
import { rollCheck } from "../checks";
import { critDice, d20, formatDice, rollDice } from "../dice";
import { lookup, type GameData } from "../game-data";
import { msg, nameOf, ref } from "../messages";
import type { Rng } from "../rng";
import { attacksPerAction, critRoll, skillDice, skillsOf } from "../skills";
import { spellDice } from "../spells";
import { attackBonus, damageBonus, spellAttack, spellDc } from "../stats";
import { hurtEnemy } from "./damage";
import type { Advantage, Targets, Turn } from "./types";
import { alive, firstAlive, isStanding, rollAttack, say, spend, withEffects } from "./utils";

/** The hero attacks better a sleeping enemy, from hiding, or after aiming. */
const heroAdvantage = ({ effects }: Turn, index: number): Advantage =>
  effects.hidden || effects.aiming || effects.asleep[index] ? 1 : 0;

/** An attack roll gives away a hidden hero and uses up the aim. */
const revealed = (turn: Turn): Turn => withEffects(turn, { hidden: false, aiming: false });

/** Damage a feature adds to a hit; `crit` rolls its dice twice too. */
function extraDamage(game: GameData, turn: Turn, index: number, key: string, crit: boolean, rng: Rng): Turn {
  const power = skillDice(game, turn.character, key);
  const enemy = turn.enemies[index];
  if (!enemy || enemy.hp <= 0 || !power) return turn;
  const dice = crit ? critDice(power) : power;
  const damage = rollDice(rng, dice);
  const params = { skill: ref("skill", key), target: nameOf(enemy), damage, dice: formatDice(dice), diceRoll: damage };
  return hurtEnemy(game, say(turn, msg("battle.skill.extra", params)), index, damage);
}

/** One weapon attack on the enemy at `index`, spending one of the attack action's attacks (or starting one). */
export function heroAttack(game: GameData, before: Turn, index: number, rng: Rng): Turn {
  const { budget, character: c } = before;
  const enemy = before.enemies[index];
  if (!enemy) return before;
  const paid = budget.attacks > 0 ? { attacks: budget.attacks - 1 } : { actions: budget.actions - 1, attacks: attacksPerAction(game, c) - 1 };
  const advantage = heroAdvantage(before, index);
  const { check, result } = rollAttack(game, rng, attackBonus(game, c), enemy.ac, critRoll(game, c), advantage);
  const names = { attacker: c.name, target: nameOf(enemy) };
  let turn = revealed(spend(before, paid));
  if (result === "miss") return say(turn, msg("battle.miss", { ...names, ...check }, "warn"));

  const crit = result === "crit";
  const dice = crit ? critDice(c.weapon.damage) : c.weapon.damage;
  const diceRoll = rollDice(rng, dice);
  const plus = damageBonus(game, c);
  const params = { ...names, damage: diceRoll + plus, plus, ...check, dice: formatDice(dice), diceRoll };
  turn = say(turn, crit ? msg("battle.crit", params, "warn") : msg("battle.hit", params));
  turn = hurtEnemy(game, turn, index, params.damage);

  if (turn.effects.marked === index) turn = extraDamage(game, turn, index, "hunters_mark", crit, rng);
  const skills = skillsOf(game, c);
  const precise = skills.includes("sneak_attack") && advantage > 0;
  const colossus = skills.includes("colossus_slayer") && enemy.hp < enemy.maxHp;
  if (!budget.extra || !(precise || colossus) || !isStanding(turn.enemies, index)) return turn;
  return extraDamage(game, spend(turn, { extra: false }), index, precise ? "sneak_attack" : "colossus_slayer", crit, rng);
}

/** Uses a feature the hero can use (see skillError): pays its cost and counts the use. */
export function heroSkill(game: GameData, before: Turn, key: string, index: number, rng: Rng): Turn {
  const used = { ...before.effects.used, [key]: (before.effects.used[key] ?? 0) + 1 };
  const turn = spend(withEffects(before, { used }), lookup(game, "skills", key).cost === "bonus" ? { bonus: false } : {});
  const c = turn.character;
  const hero = c.name;
  switch (key) {
    case "second_wind": {
      const power = skillDice(game, c, key);
      if (!power) return turn;
      const diceRoll = rollDice(rng, power);
      const character = heal(game, c, diceRoll);
      const params = { hero, skill: ref("skill", key), hp: character.hp - c.hp, dice: formatDice(power), diceRoll };
      return say({ ...turn, character }, msg("battle.skill.heal", params, "good"));
    }
    case "action_surge":
      return say(spend(turn, { actions: turn.budget.actions + 1 }), msg("battle.skill.surge", { hero }, "good"));
    case "hunters_mark": {
      const enemy = turn.enemies[index];
      return enemy ? say(withEffects(turn, { marked: index }), msg("battle.skill.mark", { hero, target: nameOf(enemy) }, "good")) : turn;
    }
    case "hide": {
      const { success, ...check } = rollCheck(game, c, "sneak", rng);
      if (!success) return say(turn, msg("battle.skill.hideFail", { hero, ...check }, "warn"));
      return say(withEffects(turn, { hidden: true }), msg("battle.skill.hide", { hero, ...check }, "good"));
    }
    case "steady_aim":
      return say(withEffects(turn, { aiming: true }), msg("battle.skill.aim", { hero }, "good"));
    default: // passive features and reactions work by themselves
      return before;
  }
}

/** Damage of a spell to the enemy at `index`, once it is rolled: fire stops regeneration and drains heal the hero. */
function spellDamage(game: GameData, turn: Turn, key: string, index: number, damage: number): Turn {
  const { fire, drain } = lookup(game, "spells", key);
  const enemy = turn.enemies[index];
  if (!enemy) return turn;
  let next = hurtEnemy(game, turn, index, damage);
  if (fire && enemy.regenerates) next = withEffects(next, { burned: { ...next.effects.burned, [index]: true } });
  if (!drain) return next;
  const character = heal(game, next.character, Math.floor(damage * drain));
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
    return spellDamage(game, say(before, msg("battle.spell.hit", { ...names, damage, dice: formatDice(power), diceRoll: damage })), key, index, damage);
  }
  const { check, result } = rollAttack(game, rng, spellAttack(game, c), enemy.ac, undefined, heroAdvantage(before, index));
  const turn = revealed(before);
  if (result === "miss") return say(turn, msg("battle.spell.miss", { ...names, ...check }, "warn"));
  const dice = result === "crit" ? critDice(power) : power;
  const damage = rollDice(rng, dice);
  const params = { ...names, damage, ...check, dice: formatDice(dice), diceRoll: damage };
  return spellDamage(game, say(turn, msg("battle.spell.strike", params, result === "crit" ? "warn" : "info")), key, index, damage);
}

/** Pays the action and the MP and casts a spell the hero can cast (see spellError). Only spells with several hits use more than one target. */
export function heroSpell(game: GameData, before: Turn, key: string, targets: Targets, rng: Rng): Turn {
  const [index] = targets;
  const { cost, roll, hits = 1, maxTargets, target } = lookup(game, "spells", key);
  const c = { ...before.character, mp: before.character.mp - cost };
  let turn = spend({ ...before, character: c }, { actions: before.budget.actions - 1 });

  if (roll === "attack" || roll === "none") {
    for (let n = 0; n < hits && alive(turn.enemies).length > 0; n++) {
      const aimed = targets[Math.min(n, targets.length - 1)] ?? index;
      turn = spellHit(game, turn, key, isStanding(turn.enemies, aimed) ? aimed : firstAlive(turn.enemies), rng);
    }
    return turn;
  }

  const save = (i: number) => {
    const bonus = turn.enemies[i]?.saves[roll] ?? 0;
    const check = { roll: d20(rng), bonus, dc: spellDc(game, c) };
    return { check, saved: check.roll + bonus >= check.dc };
  };
  const power = spellDice(game, c, key);
  if (!power) {
    const enemy = turn.enemies[index];
    if (!enemy) return turn;
    const { check, saved } = save(index);
    if (saved) return say(turn, msg("battle.spell.resist", { target: nameOf(enemy), ...check }, "warn"));
    const asleep = { ...turn.effects.asleep, [index]: true };
    return say(withEffects(turn, { asleep }), msg("battle.spell.sleep", { hero: c.name, target: nameOf(enemy), ...check }, "good"));
  }

  // The damage is rolled once for everyone, as in D&D.
  const diceRoll = rollDice(rng, power);
  const standing = turn.enemies.flatMap((e, i) => (e.hp > 0 ? [i] : []));
  turn = say(turn, msg("battle.spell.cast", { hero: c.name, spell: ref("spell", key) }));
  for (const i of target === "enemy" ? [index] : standing.slice(0, maxTargets)) {
    const enemy = turn.enemies[i];
    if (!enemy) continue;
    const { check, saved } = save(i);
    const damage = saved ? Math.floor(diceRoll / 2) : diceRoll;
    const params = { target: nameOf(enemy), damage, ...check, dice: formatDice(power), diceRoll };
    turn = spellDamage(game, say(turn, saved ? msg("battle.spell.half", params) : msg("battle.spell.burst", params)), key, i, damage);
  }
  return turn;
}
