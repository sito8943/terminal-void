// What enemies do on their turns, and the hero's automatic reactions to it.

import { critDice, d20, formatDice, rollDice } from "../dice";
import { lookup, type GameData } from "../game-data";
import { msg, nameOf, ref } from "../messages";
import type { Rng } from "../rng";
import type { EffectOf, KnownEffect, SkillEffectKind } from "../skills/types";
import { effectDice, knownEffects } from "../skills/utils";
import { spellsOf } from "../spells";
import { armorClass, maxHp, spellDc } from "../stats";
import type { Enemy, Skill, SkillEffect } from "../types";
import { healingOf } from "../damage";
import { healEnemy } from "./damage";
import { createGroup } from "./group";
import type { Advantage, Turn } from "./types";
import { enemySpell, readySpell } from "./enemySpells";
import { hurtHero, rollAttack, say, spend, withEffects } from "./utils";

/** The first shield spell the hero can raise that turns this hit into a miss, or null. */
function shieldFor(game: GameData, turn: Turn, total: number, ac: number): { key: string; ac: number; cost: number } | null {
  const { character: c, budget, effects } = turn;
  if (!effects.reactions || !budget.reaction) return null;
  const shields = spellsOf(game, c).flatMap((key) => {
    const { shield, cost } = lookup(game, "spells", key);
    return shield ? [{ key, ac: shield.ac, cost }] : [];
  });
  return shields.find((s) => total < ac + s.ac && c.mp >= s.cost) ?? null;
}

/** One attack on the hero. Returns whether it hit. */
function enemyAttack(game: GameData, before: Turn, enemy: Enemy, advantage: Advantage, crit: number, rng: Rng): { turn: Turn; hit: boolean } {
  let turn = before;
  const c = turn.character;
  const names = { attacker: nameOf(enemy), target: c.name };
  const { bonus, damage: power } = enemy.attack;
  const ac = armorClass(c) + turn.effects.shield;
  const { check, result } = rollAttack(game, rng, bonus, ac, crit, advantage);
  const shield = result === "hit" ? shieldFor(game, turn, check.roll + bonus, ac) : null;

  if (shield) {
    const { key, cost } = shield;
    turn = spend(withEffects({ ...turn, character: { ...c, mp: c.mp - cost } }, { shield: shield.ac }), { reaction: false });
    turn = say(turn, msg("battle.spell.shield", { hero: c.name, spell: ref("spell", key), ac: shield.ac, cost }, "good"));
    return { turn: say(turn, msg("battle.miss", { ...names, ...check, ac: ac + shield.ac }, "warn")), hit: false };
  }
  if (result === "miss") return { turn: say(turn, msg("battle.miss", { ...names, ...check }, "warn")), hit: false };

  const dice = result === "crit" ? critDice(power) : power;
  const total = rollDice(rng, dice);
  const soften = turn.effects.reactions && turn.budget.reaction ? knownEffects(game, c, "softenHit")[0]?.effect : undefined;
  if (soften) {
    const params = { hero: c.name, attacker: nameOf(enemy), share: soften.takes };
    turn = say(spend(turn, { reaction: false }), msg("battle.skill.dodge", params, "good"));
  }
  const damage = soften ? Math.floor(total * soften.takes) : total;
  const params = { ...names, damage, plus: 0, ...check, dice: formatDice(dice), diceRoll: total };
  const message = result === "crit" ? msg("battle.crit", params, "warn") : msg("battle.hit", params);
  return { turn: hurtHero(say(turn, message), damage), hit: true };
}

/** Enemies that regenerate recover HP before acting, unless a damage type in their `stoppedBy` hurt them since their last turn. */
function regenerate(turn: Turn, index: number, enemy: Enemy): Turn {
  if (!enemy.regenerates) return turn;
  if (turn.effects.burned[index]) {
    const burned = { ...turn.effects.burned, [index]: false };
    return say(withEffects(turn, { burned }), msg("battle.burned", { enemy: nameOf(enemy) }, "good"));
  }
  const hp = Math.min(enemy.regenerates, enemy.maxHp - enemy.hp);
  if (hp <= 0) return turn;
  const enemies = turn.enemies.map((e, i) => (i === index ? { ...e, hp: e.hp + hp } : e));
  return say({ ...turn, enemies }, msg("battle.regenerates", { enemy: nameOf(enemy), hp }, "warn"));
}

/** A sleeping enemy loses its turn, then saves again to wake up. */
function sleepOn(game: GameData, turn: Turn, index: number, enemy: Enemy, rng: Rng): Turn {
  const next = say(turn, msg("battle.asleep", { enemy: nameOf(enemy) }));
  if (d20(rng) + enemy.saves.wis < spellDc(game, turn.character)) return next;
  return say(withEffects(next, { asleep: { ...next.effects.asleep, [index]: false } }), msg("battle.wakes", { enemy: nameOf(enemy) }));
}

/** What an enemy has left of its turn. Like the hero's, filled again at each of its turns. */
interface EnemyBudget {
  actions: number;
  bonus: boolean;
  /** Its extra damage that lands once a turn is still there. */
  extra: boolean;
}

/** The skills the enemy lists, in its order. */
const enemySkills = (game: GameData, enemy: Enemy): Skill[] => (enemy.skills ?? []).map((key) => lookup(game, "skills", key));

/** The blocks of this kind in the enemy's skills. */
function enemyEffects<K extends SkillEffectKind>(game: GameData, enemy: Enemy, kind: K): KnownEffect<K>[] {
  const ofKind = (effect: SkillEffect): effect is EffectOf<K> => effect.do === kind;
  return enemySkills(game, enemy).flatMap(({ id, effects }) => effects.filter(ofKind).map((effect) => ({ key: id, effect })));
}

/** Whether the enemy at `index` can use this skill now: uses left, low enough HP, and the part of its turn it takes. */
function isReady(game: GameData, turn: Turn, index: number, enemy: Enemy, budget: EnemyBudget, { id, cost, uses, below, effects, hp = 0 }: Skill): boolean {
  const used = turn.effects.enemyUsed[index]?.[id] ?? 0;
  const paid = cost === "free" || (cost === "bonus" && budget.bonus) || (cost === "action" && budget.actions > 0);
  // Healing at full HP, or on an enemy whose type heals nothing, would be wasted: it waits.
  const useful = effects.some((effect) => effect.do !== "heal" || (enemy.hp < enemy.maxHp && healingOf(game, enemy) > 0));
  return paid && useful && enemy.hp > hp && used < (uses ?? Infinity) && enemy.hp <= enemy.maxHp * (below ?? 1);
}

/** The ones called act after everyone else, from the next round. */
function summon(game: GameData, turn: Turn, caller: Enemy, skill: string, keys: readonly string[]): Turn {
  const called = createGroup(game, keys);
  const joined = { ...turn, enemies: [...turn.enemies, ...called], order: [...turn.order, ...called.map((_, i) => turn.enemies.length + i)] };
  return say(joined, msg("boss.raises", { enemy: nameOf(caller), skill: ref("skill", skill), enemies: called.map(nameOf) }, "bad"));
}

function enemyHeal(game: GameData, turn: Turn, index: number, skill: string, effect: EffectOf<"heal">, rng: Rng): Turn {
  const enemy = turn.enemies[index];
  const power = effectDice(effect, enemy?.level ?? 1);
  if (!enemy || !power) return turn;
  const diceRoll = rollDice(rng, power);
  const { turn: healed, hp } = healEnemy(game, turn, index, diceRoll);
  return say(healed, msg("battle.skill.heal", { hero: nameOf(enemy), skill: ref("skill", skill), hp, dice: formatDice(power), diceRoll }, "bad"));
}

/** The enemy at `index` uses a skill: pays it, counts the use, and does every block of it, in order. */
function useEnemySkill(game: GameData, before: Turn, index: number, budget: EnemyBudget, { id, cost, effects, hp = 0 }: Skill, rng: Rng): { turn: Turn; budget: EnemyBudget } {
  const own = before.effects.enemyUsed[index] ?? {};
  const used = withEffects(before, { enemyUsed: { ...before.effects.enemyUsed, [index]: { ...own, [id]: (own[id] ?? 0) + 1 } } });
  const payer = used.enemies[index];
  const counted = hp && payer ? say({ ...used, enemies: used.enemies.map((e, i) => (i === index ? { ...e, hp: e.hp - hp } : e)) }, msg("battle.paysHp", { hero: nameOf(payer), hp }, "good")) : used;
  const paid = { ...budget, bonus: budget.bonus && cost !== "bonus", actions: budget.actions - (cost === "action" ? 1 : 0) };
  return effects.reduce(
    (now, effect) => {
      const enemy = now.turn.enemies[index];
      if (!enemy) return now;
      switch (effect.do) {
        case "summon":
          return { ...now, turn: summon(game, now.turn, enemy, id, effect.enemies) };
        case "heal":
          return { ...now, turn: enemyHeal(game, now.turn, index, id, effect, rng) };
        case "extraActions":
          return { turn: say(now.turn, msg("battle.skill.surge", { hero: nameOf(enemy) }, "bad")), budget: { ...now.budget, actions: now.budget.actions + effect.count } };
        default:
          // The checker says which blocks an enemy can't use yet.
          return now;
      }
    },
    { turn: counted, budget: paid },
  );
}

/** Extra damage of its skills on a hit that landed: only on a hero already wounded, for now. */
function extraDamage(game: GameData, before: Turn, enemy: Enemy, wounded: boolean, budget: EnemyBudget, rng: Rng): { turn: Turn; budget: EnemyBudget } {
  let turn = before;
  let left = budget;
  for (const { key, effect } of enemyEffects(game, enemy, "extraDamage")) {
    if (effect.when !== "wounded" || !wounded || (effect.oncePerTurn && !left.extra) || turn.character.hp <= 0) continue;
    const dice = effectDice(effect, enemy.level ?? 1);
    if (!dice) continue;
    const damage = rollDice(rng, dice);
    if (effect.oncePerTurn) left = { ...left, extra: false };
    const params = { skill: ref("skill", key), target: turn.character.name, damage, dice: formatDice(dice), diceRoll: damage };
    turn = hurtHero(say(turn, msg("battle.skill.extra", params, "bad")), damage);
  }
  return { turn, budget: left };
}

/** One action of attacks: as many as its attack or its skills give. */
function attackAction(game: GameData, before: Turn, enemy: Enemy, budget: EnemyBudget, rng: Rng): { turn: Turn; budget: EnemyBudget } {
  const count = Math.max(enemy.attack.count, ...enemyEffects(game, enemy, "attacks").map(({ effect }) => effect.count));
  const crit = Math.min(game.rules.critRoll, ...enemyEffects(game, enemy, "critFrom").map(({ effect }) => effect.roll));
  const wary = knownEffects(game, before.character, "guardAfterHit").length > 0;
  let now = { turn: before, budget };
  let wasHit = false;
  for (let n = 0; n < count && now.turn.character.hp > 0; n++) {
    const c = now.turn.character;
    const wounded = c.hp < maxHp(game, c.stats, c.level);
    const worse = now.turn.effects.hidden || (wary && wasHit);
    // A sleeping hero is easier to hit.
    const advantage = worse ? -1 : now.turn.effects.heroAsleep > 0 ? 1 : 0;
    const attack = enemyAttack(game, now.turn, enemy, advantage, crit, rng);
    now = attack.hit ? extraDamage(game, attack.turn, enemy, wounded, now.budget, rng) : { ...now, turn: attack.turn };
    wasHit ||= attack.hit;
  }
  return now;
}

/** The enemy at `index` takes its whole turn: each skill it can use, in its order, then a spell or its attacks with each action left. */
export function enemyTurn(game: GameData, before: Turn, index: number, rng: Rng): Turn {
  const enemy = before.enemies[index];
  if (!enemy || enemy.hp <= 0) return before;
  const turn = regenerate(before, index, enemy);
  if (turn.effects.asleep[index]) return sleepOn(game, turn, index, enemy, rng);

  let now = { turn, budget: { actions: 1, bonus: true, extra: true } };
  for (const skill of enemySkills(game, enemy)) {
    const self = now.turn.enemies[index] ?? enemy;
    if (skill.cost !== "passive" && skill.cost !== "reaction" && isReady(game, now.turn, index, self, now.budget, skill)) now = useEnemySkill(game, now.turn, index, now.budget, skill, rng);
  }
  // Each action left: a spell it can cast, otherwise its attacks.
  while (now.budget.actions > 0 && now.turn.character.hp > 0) {
    const self = now.turn.enemies[index] ?? enemy;
    const spell = readySpell(game, now.turn, self);
    const budget = { ...now.budget, actions: now.budget.actions - 1 };
    now = spell ? { turn: enemySpell(game, now.turn, index, spell, rng), budget } : attackAction(game, now.turn, self, budget, rng);
  }
  return now.turn;
}
