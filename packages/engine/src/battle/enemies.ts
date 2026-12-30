// What enemies do on their turns, and the hero's automatic reactions to it.

import { enemyCheck } from "../checks";
import { enemyTypeOf, healingOf, typeAndGroup } from "../damage";
import { critDice, d20, formatDice, rollDice } from "../dice";
import type { Effect, EffectTarget, LessDamage, PassiveEffects } from "../effects/types";
import { isPassive, isUsed, toOf } from "../effects/moments";
import { effectDice, enemyUser, healLimit, heroUser, isAttack } from "../effects/utils";
import { lookup, type GameData } from "../game-data";
import { msg, nameOf, ref } from "../messages";
import { pick, type Rng } from "../rng";
import type { KnownEffect } from "../skills/types";
import { knownEffects, passivesIn, spendUses, usesFor, usesLeftOf } from "../skills/utils";
import { spellsOf } from "../spells";
import { maxHp } from "../stats";
import type { Enemy, EnemyAttackOption, Mechanic, MechanicCondition, Skill } from "../types";
import { keepFocus, wasHurt } from "./concentration";
import { canReact, cantAttack, combine, conditionAdvantage, conditionDamage, endByAttack, enemyHas, heroHas, hitHero, isForAttacksNow, isHeldUpClose, skipsTurn } from "./conditions";
import { extraParts, hurtHero } from "./damage";
import { enemyEffects, type EnemyBudget, type EnemyMove } from "./enemyEffects";
import { answered, enemySpell, readySpell } from "./enemySpells";
import { heroAnswer } from "./hero";
import { heroImmune } from "./landing";
import { cutRoll, react, readyReaction, sendBack } from "./reactions";
import { heroArmor } from "./strikes";
import { roomFor } from "./summon";
import { conditionsAtStart } from "./turnStart";
import type { Advantage, Turn } from "./types";
import { isStanding, rollAttack, say, spend, withEffects } from "./utils";

/** The first shield spell the hero can raise that turns this hit into a miss, or null. */
function shieldFor(game: GameData, turn: Turn, total: number, ac: number): { key: string; ac: number; cost: number } | null {
  const c = turn.character;
  if (turn.effects.form || !canReact(game, turn)) return null;
  const shields = spellsOf(game, c).flatMap((key) => {
    const { reaction, effects, cost } = lookup(game, "spells", key);
    return reaction ? effects.flatMap((effect) => (isPassive(effect, "armor.hurt") ? [{ key, ac: effect.ac, cost }] : [])) : [];
  });
  return shields.find((s) => total < ac + s.ac && c.mp >= s.cost) ?? null;
}

/** The attack it makes this time: its `attack`, or one of its `or` at random (the dice are only rolled when it has a choice). */
function chooseAttack({ attack }: Enemy, rng: Rng): Omit<EnemyAttackOption, "name"> & { bonus: number; name?: string } {
  const { or = [], count: _, ...first } = attack;
  const chosen = or.length > 0 ? pick(rng, [first, ...or]) : first;
  return { ...chosen, bonus: chosen.bonus ?? attack.bonus };
}

/** One attack on the hero. Returns whether it hit, its damage type, and the reaction that took all of its own damage off. */
function enemyAttack(game: GameData, before: Turn, index: number, enemy: Enemy, base: Advantage, crit: number, rng: Rng): { turn: Turn; hit: boolean; damageType?: string; stopped?: KnownEffect<LessDamage> } {
  let turn = before;
  const c = turn.character;
  const { bonus, damage: power, damageType, extraDamage: parts, name, ranged, onHit } = chooseAttack(enemy, rng);
  const { heroConditions, conditions } = turn.effects;
  const advantage = combine(base, conditionAdvantage(game, conditions[index] ?? [], heroConditions, ranged === true));
  const names = { attacker: nameOf(enemy), target: c.name, ...(name !== undefined && { weapon: ref("attack", name) }) };
  const ac = heroArmor(game, turn);
  const rolled = rollAttack(game, rng, bonus, ac, crit, advantage);
  let { check } = rolled;
  turn = endByAttack(game, turn, "hero");
  // Up close, any hit on a paralyzed hero is critical.
  let result = rolled.result === "hit" && isHeldUpClose(game, heroConditions, ranged === true) ? "crit" : rolled.result;
  const shield = result === "hit" ? shieldFor(game, turn, check.roll + bonus, ac) : null;

  if (shield) {
    const { key, cost } = shield;
    turn = spend(withEffects({ ...turn, character: { ...c, mp: c.mp - cost } }, { shield: shield.ac }), { reaction: false });
    turn = say(turn, msg("battle.spell.shield", { hero: c.name, spell: ref("spell", key), ac: shield.ac, cost }, "good"));
    return { turn: say(turn, msg("battle.miss", { ...names, ...check, ac: ac + shield.ac }, "warn")), hit: false, damageType };
  }
  if (result === "hit") {
    const cut = cutRoll(game, turn, enemy, check, rng);
    ({ turn, check } = cut);
    if (cut.missed) result = "miss";
  }
  if (result === "miss") return { turn: say(turn, msg("battle.miss", { ...names, ...check }, "warn")), hit: false, damageType };

  const dice = result === "crit" ? critDice(power) : power;
  const diceRoll = rollDice(rng, dice);
  const plus = conditionDamage(game, conditions[index] ?? []);
  const total = Math.max(diceRoll + plus, 0);
  const stops = ({ types }: LessDamage) => !types || (damageType !== undefined && typeAndGroup(game, damageType).some((id) => types.includes(id)));
  const reaction = readyReaction(game, turn, "lessDamage.hurt", (effect) => effect.takes !== undefined && stops(effect));
  const takes = reaction?.effect.takes;
  if (reaction && takes !== undefined) {
    const params = { hero: c.name, attacker: nameOf(enemy), share: takes };
    turn = say(react(game, turn, reaction.key), msg("battle.skill.dodge", params, "good"));
  }
  const deflect = reaction ? undefined : readyReaction(game, turn, "lessDamage.hurt", (effect) => effect.takes === undefined && stops(effect));
  const lessDice = deflect && effectDice(deflect.effect, heroUser(game, c));
  const less = lessDice ? Math.max(rollDice(rng, lessDice), 0) : 0;
  if (deflect) turn = say(react(game, turn, deflect.key), msg("battle.skill.deflect", { hero: c.name, skill: ref("skill", deflect.key), attacker: nameOf(enemy), less }, "good"));
  const damage = Math.max((takes === undefined ? total : Math.floor(total * takes)) - less, 0);
  const params = { ...names, damage, plus, ...check, dice: formatDice(dice), diceRoll };
  const message = result === "crit" ? msg("battle.crit", params, "warn") : msg("battle.hit", params);
  const hurt = extraParts(game, hurtHero(game, say(turn, message), damage, damageType).turn, "hero", parts, rng, { crit: result === "crit", share: takes ?? 1, less: Math.max(less - total, 0) });
  return { turn: onHit ? hitHero(game, hurt, onHit, rng) : hurt, hit: true, damageType, ...(less >= total && { stopped: deflect }) };
}

/** MP an enemy gets back before acting: a share (its own `regeneratesMp`, else its type's) of the MP it started with, 1 at least. */
function regenerateMp(game: GameData, turn: Turn, index: number, enemy: Enemy): Turn {
  const share = enemy.regeneratesMp ?? enemyTypeOf(game, enemy)?.regeneratesMp ?? 0;
  const most = enemy.maxMp ?? game.enemies[enemy.id]?.mp ?? 0;
  if (share <= 0 || most <= 0) return turn;
  const mp = Math.min(Math.max(Math.floor(most * share), 1), most - (enemy.mp ?? 0));
  if (mp <= 0) return turn;
  const enemies = turn.enemies.map((e, i) => (i === index ? { ...e, mp: (e.mp ?? 0) + mp } : e));
  return say({ ...turn, enemies }, msg("battle.regeneratesMp", { enemy: nameOf(enemy), mp }, "warn"));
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

/** The skills the enemy lists, in its order. */
const enemySkills = (game: GameData, enemy: Enemy): Skill[] => (enemy.skills ?? []).map((key) => lookup(game, "skills", key));

/** The effects of this kind that work by themselves at this moment in the enemy's skills. */
const knownToEnemy = <K extends keyof PassiveEffects>(game: GameData, enemy: Enemy, kind: K): KnownEffect<PassiveEffects[K]>[] => passivesIn(game, enemy.skills ?? [], kind);

/** Pack Tactics: another enemy of the battle still stands and can act (asleep or paralyzed ones don't count; prone ones do). */
const hasAlly = (game: GameData, turn: Turn, index: number): boolean =>
  turn.enemies.some((other, i) => i !== index && other.hp > 0 && !skipsTurn(game, turn.effects.conditions[i] ?? []));

/** Whether this effect would do something now, used by the enemy at `index`. */
function isUseful(game: GameData, turn: Turn, index: number, enemy: Enemy, budget: EnemyBudget, effect: Effect): boolean {
  switch (effect.do) {
    // At full HP, or on an enemy whose type heals nothing, it would be wasted.
    case "heal":
      return effect.when !== "hit" && enemy.hp < healLimit(effect, enemy.maxHp) && healingOf(game, enemy) > 0;
    case "summon":
      return roomFor(turn) > 0;
    case "condition":
      if (toOf(effect) === "self") return !enemyHas(turn, index, effect.condition) && (budget.actions > 0 || !isForAttacksNow(game, effect.condition));
      return !heroHas(turn, effect.condition) && !heroImmune(game, turn, effect.condition);
    case "hide":
      return !turn.effects.enemyHidden[index];
    default:
      return true;
  }
}

const isFor = (to: EffectTarget) => (effect: Effect): boolean => toOf(effect) === to;

/** What an enemy's skill does now. One that can be for an ally or for its enemy (D&D's Divine Spark) is for itself while that helps, and then for the hero. */
function chosenEffects(game: GameData, turn: Turn, index: number, enemy: Enemy, budget: EnemyBudget, { effects }: Skill): readonly Effect[] {
  if (!effects.some(isFor("ally")) || !effects.some(isFor("enemy"))) return effects;
  const helps = effects.some((effect) => isFor("ally")(effect) && isUseful(game, turn, index, enemy, budget, effect));
  return effects.filter((effect) => !isFor(helps ? "enemy" : "ally")(effect));
}

/** Whether the enemy at `index` can use this skill now: uses left, low enough HP, the part of its turn it takes, and something for it to do. */
function isReady(game: GameData, turn: Turn, index: number, enemy: Enemy, budget: EnemyBudget, skill: Skill): boolean {
  const { cost, below, hp = 0 } = skill;
  const left = usesLeftOf(game, skill, enemyUser(enemy), turn.effects.enemyUsed[index] ?? {}) ?? Infinity;
  const paid = cost === "free" || (cost === "bonus" && budget.bonus) || (cost === "action" && budget.actions > 0);
  const useful = chosenEffects(game, turn, index, enemy, budget, skill).some((effect) => isUseful(game, turn, index, enemy, budget, effect));
  return paid && useful && enemy.hp > hp && left > 0 && enemy.hp <= enemy.maxHp * (below ?? 1);
}

/** The enemy at `index` uses a skill: pays it, counts the use, and does every effect of it, in order. */
function useEnemySkill(game: GameData, before: Turn, index: number, budget: EnemyBudget, skill: Skill, rng: Rng, free = false): EnemyMove {
  const { id, cost, effects, hp: price = 0 } = skill;
  const hp = free ? 0 : price;
  const own = before.effects.enemyUsed[index] ?? {};
  const payer = before.enemies[index];
  // It takes a pool of points whole.
  const amount = payer && effects.some((effect) => effect.do === "heal" && "points" in effect && effect.points) ? (usesFor(game, skill, enemyUser(payer)) ?? 1) : undefined;
  const used = withEffects(before, { enemyUsed: { ...before.effects.enemyUsed, [index]: spendUses(game, own, skill, amount) as Record<string, number> } });
  const counted = hp && payer ? say({ ...used, enemies: used.enemies.map((e, i) => (i === index ? { ...e, hp: e.hp - hp } : e)) }, msg("battle.paysHp", { hero: nameOf(payer), hp }, "good")) : used;
  const paid = free ? budget : { ...budget, bonus: budget.bonus && cost !== "bonus", actions: budget.actions - (cost === "action" ? 1 : 0) };
  const chosen = payer ? chosenEffects(game, before, index, payer, budget, skill) : effects;
  const done = enemyEffects(game, { turn: counted, budget: paid }, index, { ref: "skill", id }, chosen.filter(isUsed), rng);
  return { ...done, turn: answered(game, counted, done.turn, index, rng) };
}

/** Extra damage of its skills on a hit that landed, of its own damage type or the attack's: only on a hero already wounded, for now. */
function extraDamage(game: GameData, before: Turn, index: number, enemy: Enemy, wounded: boolean, budget: EnemyBudget, rng: Rng, damageType?: string): EnemyMove {
  let turn = before;
  let left = budget;
  for (const { key, effect } of knownToEnemy(game, enemy, "damage.hit")) {
    if (effect.if !== "wounded" || effect.spell !== undefined || !wounded || (effect.while !== undefined && !enemyHas(turn, index, effect.while)) || (effect.oncePerTurn && !left.extra) || turn.character.hp <= 0) continue;
    const dice = effectDice(effect, enemyUser(enemy));
    if (!dice) continue;
    const damage = rollDice(rng, dice);
    if (effect.oncePerTurn) left = { ...left, extra: false };
    const params = { skill: ref("skill", key), target: turn.character.name, damage, dice: formatDice(dice), diceRoll: damage };
    turn = hurtHero(game, say(turn, msg("battle.skill.extra", params, "bad")), damage, effect.damageType ?? damageType).turn;
  }
  return { turn, budget: left };
}

/** Before it attacks, an enemy looks for a hidden hero: its spot check against the hero's hide roll. Finding them ends the hiding. */
function search(game: GameData, turn: Turn, enemy: Enemy, rng: Rng): Turn {
  if (!turn.effects.hidden) return turn;
  const roll = d20(rng);
  const bonus = enemyCheck(game, enemy, "spot") ?? 0;
  const target = turn.effects.hideTotal;
  if (roll + bonus < target) return turn;
  return say(withEffects(turn, { hidden: false, hideTotal: 0 }), msg("battle.found", { hero: nameOf(enemy), roll, bonus, target }, "bad"));
}

/** One action of attacks: as many as its attack or its skills give. */
function attackAction(game: GameData, seeking: Turn, index: number, enemy: Enemy, budget: EnemyBudget, rng: Rng): EnemyMove {
  const before = search(game, seeking, enemy, rng);
  const count = Math.max(enemy.attack.count, ...knownToEnemy(game, enemy, "moreAttacks.always").map(({ effect }) => effect.perAction));
  const steady = knownToEnemy(game, enemy, "roll.always");
  const crit = Math.min(game.rules.critRoll, ...steady.flatMap(({ effect }) => effect.critFrom ?? []));
  const wary = knownEffects(game, before.character, "roll.hurt").some(({ effect }) => effect.gives === "disadvantage");
  const pack = steady.some(({ effect }) => effect.if === "pack");
  let now = { turn: before, budget };
  let wasHit = false;
  // The hero may answer a hit and bring it down: it attacks no more.
  for (let n = 0; n < count && now.turn.character.hp > 0 && isStanding(now.turn.enemies, index); n++) {
    const c = now.turn.character;
    const wounded = c.hp < maxHp(game, c.stats, c.level);
    const worse = now.turn.effects.hidden || (wary && wasHit);
    // A hero an enemy's pack stands around is easier to hit, and so is one it attacks from hiding (a sleeping one: its conditions).
    const hiding = (now.turn.effects.enemyHidden[index] ?? 0) > 0;
    const advantage = combine(worse ? -1 : 0, hiding || (pack && hasAlly(game, now.turn, index)) ? 1 : 0);
    // Its attack gives it away.
    const shown = hiding ? withEffects(now.turn, { enemyHidden: { ...now.turn.effects.enemyHidden, [index]: 0 } }) : now.turn;
    const attack = enemyAttack(game, shown, index, enemy, advantage, crit, rng);
    now = attack.hit ? extraDamage(game, attack.turn, index, enemy, wounded, now.budget, rng, attack.damageType) : { ...now, turn: attack.turn };
    if (attack.stopped && !wasHurt(shown, now.turn)) now = { ...now, turn: sendBack(game, now.turn, attack.stopped, index, attack.damageType, rng) };
    if (wasHurt(shown, now.turn)) now = { ...now, turn: heroAnswer(game, keepFocus(game, shown, now.turn, rng), index, rng) };
    else now = { ...now, turn: keepFocus(game, shown, now.turn, rng) };
    wasHit ||= attack.hit;
  }
  return now;
}

/** Whether a mechanic's condition holds for the enemy at `index` now. */
const holds = (turn: Turn, index: number, enemy: Enemy, { hpBelow, fromRound, alone, mpAtLeast }: MechanicCondition): boolean =>
  (hpBelow === undefined || enemy.hp <= enemy.maxHp * hpBelow) &&
  (mpAtLeast === undefined || (enemy.mp ?? 0) >= mpAtLeast) &&
  (fromRound === undefined || turn.effects.round >= fromRound) &&
  (!alone || turn.enemies.every((e, i) => i === index || e.hp <= 0));

/** A mechanic with `pays` can only fire if the enemy could use it on its own now: its MP, HP, uses and part of the turn. */
function canPay(game: GameData, { turn, budget }: EnemyMove, index: number, enemy: Enemy, { cast, use }: Mechanic): boolean {
  if (cast) {
    const { cost, hp = 0 } = lookup(game, "spells", cast);
    return budget.actions > 0 && (enemy.mp ?? 0) >= cost && enemy.hp > hp;
  }
  if (!use) return false;
  const skill = lookup(game, "skills", use);
  return skill.cost !== "passive" && skill.cost !== "reaction" && isReady(game, turn, index, enemy, budget, skill);
}

/** Whether a mechanic would call others to a battle that has no room: it waits for some to fall. */
function callsToFull(game: GameData, turn: Turn, { cast, use }: Mechanic): boolean {
  if (roomFor(turn) > 0) return false;
  const effects = cast ? lookup(game, "spells", cast).effects : use ? lookup(game, "skills", use).effects : [];
  return effects.some((effect) => effect.do === "summon");
}

/** Each mechanic whose condition holds and has uses left fires, in order, needing nothing; its `cost` comes off the turn. */
function useMechanics(game: GameData, start: EnemyMove, index: number, rng: Rng): EnemyMove {
  const mechanics: readonly Mechanic[] = start.turn.enemies[index]?.mechanics ?? [];
  return mechanics.reduce((now, mechanic, n) => {
    const enemy = now.turn.enemies[index];
    const key = `mechanic:${n}`;
    const own = now.turn.effects.enemyUsed[index] ?? {};
    if (!enemy || enemy.hp <= 0 || now.turn.character.hp <= 0 || (own[key] ?? 0) >= (mechanic.uses ?? 1) || !holds(now.turn, index, enemy, mechanic.when) || callsToFull(game, now.turn, mechanic)) return now;
    if (mechanic.pays && !canPay(game, now, index, enemy, mechanic)) return now;
    const counted = withEffects(now.turn, { enemyUsed: { ...now.turn.effects.enemyUsed, [index]: { ...own, [key]: (own[key] ?? 0) + 1 } } });
    if (mechanic.pays) {
      // A spell takes an action, like any of its spells; a skill pays what it says.
      if (mechanic.cast) return enemySpell(game, { turn: counted, budget: { ...now.budget, actions: now.budget.actions - 1 } }, index, mechanic.cast, rng);
      if (mechanic.use) return useEnemySkill(game, counted, index, now.budget, lookup(game, "skills", mechanic.use), rng);
    }
    const budget = { ...now.budget, actions: Math.max(now.budget.actions - (mechanic.cost === "action" ? 1 : 0), 0), bonus: now.budget.bonus && mechanic.cost !== "bonus" };
    if (mechanic.cast) return enemySpell(game, { turn: counted, budget }, index, mechanic.cast, rng, true);
    if (mechanic.use) return useEnemySkill(game, counted, index, budget, lookup(game, "skills", mechanic.use), rng, true);
    return { turn: counted, budget };
  }, start);
}

/** Skills that only hide wait until it has attacked, like a goblin that shoots and then slips away. */
const hides = (skill: Skill): boolean => skill.effects.length > 0 && skill.effects.every((effect) => effect.do === "hide");

/** The enemy at `index` takes its whole turn: its mechanics, each skill it can use, in its order, then a spell or its attacks with each action left. */
export function enemyTurn(game: GameData, before: Turn, index: number, rng: Rng): Turn {
  const enemy = before.enemies[index];
  if (!enemy || enemy.hp <= 0) return before;
  const turn = regenerateMp(game, regenerate(before, index, enemy), index, enemy);
  // Its conditions first: their damage, the ones that end; paralyzed, it loses the turn.
  const started = conditionsAtStart(game, turn, index, rng);
  if (started.skips) return started.turn;

  let now = useMechanics(game, { turn: started.turn, budget: { actions: 1, bonus: true, extra: true } }, index, rng);
  const useReady = (skills: readonly Skill[]) => {
    for (const skill of skills) {
      const self = now.turn.enemies[index] ?? enemy;
      if (skill.cost !== "passive" && skill.cost !== "reaction" && isReady(game, now.turn, index, self, now.budget, skill)) now = useEnemySkill(game, now.turn, index, now.budget, skill, rng);
    }
  };
  useReady(enemySkills(game, enemy).filter((skill) => !hides(skill)));
  // Each action left: a spell it can cast, otherwise its attacks.
  while (now.budget.actions > 0 && now.turn.character.hp > 0 && isStanding(now.turn.enemies, index)) {
    const self = now.turn.enemies[index] ?? enemy;
    const spell = readySpell(game, now.turn, self);
    const budget = { ...now.budget, actions: now.budget.actions - 1 };
    // Charmed: no attacks; a spell that doesn't attack still goes.
    if (cantAttack(game, now.turn.effects.conditions[index] ?? []) && (!spell || isAttack(lookup(game, "spells", spell).effects))) break;
    now = spell ? enemySpell(game, { turn: now.turn, budget }, index, spell, rng) : attackAction(game, now.turn, index, self, budget, rng);
  }
  if (now.turn.character.hp > 0) useReady(enemySkills(game, enemy).filter(hides));
  return now.turn;
}
