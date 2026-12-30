// What the hero does: weapon attacks, class features and spells. Costs are paid here; battle.ts checks them first.

import { heal } from "../character";
import { hasCheck, rollCheck } from "../checks";
import { defend, isConditionImmune } from "../damage";
import { critDice, formatDice, rollDice } from "../dice";
import { lookup, type GameData } from "../game-data";
import { msg, nameOf, ref } from "../messages";
import type { Rng } from "../rng";
import type { EffectOf, SkillTarget } from "../skills/types";
import { aimedEffects, attacksPerAction, critRoll, effectDice, formAt, healLimit, heroUser, knownEffects, skillUsesLeft, spendUses, wasted } from "../skills/utils";
import { spellCondition, spellCost, spellDice, spellHits, spellsOf } from "../spells/utils";
import { armorClass, attackBonus, damageBonus, heroModifier, mainBonus, maxHp, proficiency, spellAttack, spellDc } from "../stats";
import type { ConditionHit, DamageCondition, DamagePart, Dice, Ref, SkillEffect, UnarmedStrikes } from "../types";
import { concentrate, keptBy } from "./concentration";
import { canReact, checkEdge, combine, conditionAdvantage, conditionAttack, conditionDamage, conditionDefenses, conditionSave, conditionSpellDc, enemyHas, endByAttack, gainCondition, heroHas, hitEnemy, isHeldUpClose, shove, spellEdge, withCondition } from "./conditions";
import { DAMAGE_PRIORITY } from "./constants";
import { extraParts, gainTempHp, hurtEnemy, saveOrHurt, type PartRoll } from "./damage";
import { inspireAttack } from "./inspire";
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

/** The hero's armor in this battle: theirs or their form's, and what a shield spell adds. */
export const heroArmor = (game: GameData, { character, effects }: Turn): number =>
  (effects.form ? lookup(game, "enemies", effects.form).ac : armorClass(game, character)) + effects.shield;

/** Damage a skill or a mark adds to a hit; a critical one rolls its dice twice too. */
function extraDamage(game: GameData, turn: Turn, source: Ref, power: Dice | null, ownType: string | undefined, { index, crit, damageType }: Strike, rng: Rng): Turn {
  const enemy = turn.enemies[index];
  if (!enemy || enemy.hp <= 0 || !power) return turn;
  const dice = crit ? critDice(power) : power;
  const damage = rollDice(rng, dice);
  const params = { skill: source, target: nameOf(enemy), damage, dice: formatDice(dice), diceRoll: damage };
  return hurtEnemy(game, say(turn, msg("battle.skill.extra", params)), index, damage, rng, ownType ?? damageType);
}

/** The damage of the mark of a spell the hero keeps up (Hex). */
function markDamage(game: GameData, turn: Turn, strike: Strike, rng: Rng): Turn {
  const key = turn.effects.concentration;
  const marks = key ? lookup(game, "spells", key).marks : undefined;
  if (!key || !marks || turn.effects.marked !== strike.index || (strike.spell && !marks.spells)) return turn;
  return extraDamage(game, turn, ref("spell", key), marks.dice, marks.damageType, strike, rng);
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
  const user = heroUser(game, before.character);
  const turn = always.reduce((t, { key, effect }) => extraDamage(game, t, ref("skill", key), effectDice(effect, user), effect.damageType, strike, rng), markDamage(game, before, strike, rng));
  const once = extras.find(({ effect }) => effect.oncePerTurn);
  if (!once || !turn.budget.extra || !isStanding(turn.enemies, strike.index)) return turn;
  return extraDamage(game, spend(turn, { extra: false }), ref("skill", once.key), effectDice(once.effect, user), once.effect.damageType, strike, rng);
}

/** A weapon attack that missed: a skill like Graze still does some damage. */
function graze(game: GameData, turn: Turn, index: number, rng: Rng): Turn {
  const { character: c, enemies } = turn;
  const enemy = enemies[index];
  const skill = knownEffects(game, c, "missDamage")[0];
  const damage = skill ? heroModifier(game, c, skill.effect.stat) : 0;
  if (!enemy || !skill || damage <= 0) return turn;
  const params = { skill: ref("skill", skill.key), hero: c.name, target: nameOf(enemy), damage };
  return hurtEnemy(game, say(turn, msg("battle.skill.graze", params)), index, damage, rng, c.weapon.damageType);
}

/** What the hero strikes with. */
interface Arms {
  bonus: number;
  crit: number;
  dice: Dice;
  /** Added to the dice, and said apart from them. */
  plus: number;
  ranged: boolean;
  damageType?: string;
  extraDamage?: readonly DamagePart[];
  onHit?: ConditionHit;
  /** The weapon in their hands, not their fists or a beast's teeth. */
  weapon: boolean;
}

/** The attack of the hero's form, their unarmed strikes, or their weapon. */
function armsOf(game: GameData, turn: Turn, unarmed?: UnarmedStrikes): Arms {
  const { character: c, effects } = turn;
  if (effects.form) {
    const { bonus, damage, damageType, extraDamage: parts, ranged = false, onHit } = lookup(game, "enemies", effects.form).attack;
    return { bonus, crit: game.rules.critRoll, dice: damage, plus: 0, ranged, damageType, extraDamage: parts, onHit, weapon: false };
  }
  const { damageType, extraDamage: parts, ranged = false, damage } = c.weapon;
  if (unarmed) return { bonus: proficiency(game, c.level) + mainBonus(game, c), crit: game.rules.critRoll, dice: unarmed.damage, plus: mainBonus(game, c), ranged: false, damageType: unarmed.damageType, weapon: false };
  return { bonus: attackBonus(game, c) + conditionAttack(game, turn), crit: critRoll(game, c), dice: damage, plus: damageBonus(game, c), ranged, damageType, extraDamage: parts, weapon: true };
}

/** One attack on the enemy at `index`, already paid for: seeks it if hidden, rolls, and adds the skills' damage. */
function weaponStrike(game: GameData, start: Turn, index: number, rng: Rng, unarmed?: UnarmedStrikes): Turn {
  const enemy = start.enemies[index];
  if (!enemy) return start;
  const before = seek(game, start, index, rng);
  const { character: c } = before;
  const arms = armsOf(game, before, unarmed);
  const { ranged, damageType } = arms;
  const targetConditions = before.effects.conditions[index] ?? [];
  const advantage = combine(heroAdvantage(before, index), conditionAdvantage(game, before.effects.heroConditions, targetConditions, ranged));
  const { turn: rolled, check, result: landed } = inspireAttack(game, before, rollAttack(game, rng, arms.bonus, enemy.ac, arms.crit, advantage), rng);
  // Up close, any hit on a paralyzed one is critical.
  const result = landed === "hit" && isHeldUpClose(game, targetConditions, ranged) ? "crit" : landed;
  const names = { attacker: c.name, target: nameOf(enemy) };
  let turn = endByAttack(game, revealed(spend(rolled, { hit: undefined })), index);
  if (result === "miss") {
    const missed = say(turn, msg("battle.miss", { ...names, ...check }, "warn"));
    return arms.weapon ? graze(game, missed, index, rng) : missed;
  }

  const crit = result === "crit";
  const dice = crit ? critDice(arms.dice) : arms.dice;
  const diceRoll = rollDice(rng, dice);
  const plus = arms.plus + conditionDamage(game, before.effects.heroConditions);
  const params = { ...names, damage: diceRoll + plus, plus, ...check, dice: formatDice(dice), diceRoll };
  turn = say(turn, crit ? msg("battle.crit", params, "warn") : msg("battle.hit", params));
  turn = extraParts(game, hurtEnemy(game, turn, index, params.damage, rng, damageType), index, arms.extraDamage, rng, { crit });
  if (arms.onHit) turn = hitEnemy(game, turn, index, arms.onHit, rng);
  return extraDamages(game, spend(turn, { hit: { index, crit, ranged } }), { index, crit, advantage, wounded: enemy.hp < enemy.maxHp, damageType }, rng);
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

/** One attack on the enemy at `index`: one of the attack action's (or its first), and after them, an unarmed strike a skill gave. */
export function heroAttack(game: GameData, start: Turn, index: number, rng: Rng): Turn {
  if (!start.enemies[index]) return start;
  const { budget, character: c, effects } = start;
  const { unarmed } = budget;
  if (budget.attacks <= 0 && budget.actions <= 0 && unarmed) return weaponStrike(game, spend(start, { unarmed: { ...unarmed, count: unarmed.count - 1 } }), index, rng, unarmed);
  const perAction = effects.form ? lookup(game, "enemies", effects.form).attack.count : attacksPerAction(game, c);
  const paid = budget.attacks > 0 ? { attacks: budget.attacks - 1 } : { actions: budget.actions - 1, attacks: perAction - 1 };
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
    case "moreAttacks": {
      const { count, damageType } = effect;
      const damage = effectDice(effect, heroUser(game, turn.character));
      const more = damage ? { unarmed: { count: (turn.budget.unarmed?.count ?? 0) + count, damage, damageType } } : { attacks: turn.budget.attacks + count };
      return say(spend(turn, more), msg("battle.skill.attacks", { hero, skill: ref("skill", key), count }, "good"));
    }
    case "inspire": {
      const dice = effectDice(effect, heroUser(game, turn.character)) ?? effect.dice;
      return say(withEffects(turn, { inspired: { skill: key, dice } }), msg("battle.skill.inspire", { hero, skill: ref("skill", key), dice: formatDice(dice) }, "good"));
    }
    case "quicken":
      return say(spend(turn, { quickened: true }), msg("battle.skill.quicken", { hero, skill: ref("skill", key) }, "good"));
    case "shapeshift":
      return shapeshift(turn, key, effect);
    case "markEnemy": {
      const enemy = turn.enemies[index];
      return enemy ? say(withEffects(turn, { marked: index }), msg("battle.skill.mark", { hero, target: nameOf(enemy) }, "good")) : turn;
    }
    case "conceal":
      return conceal(game, turn, effect, rng);
    case "shove":
      return shove(game, turn, effect, index, rng);
    case "damage": {
      const enemy = turn.enemies[index];
      const power = effectDice(effect, heroUser(game, turn.character));
      if (!enemy || !power) return turn;
      const { save, dcStat, damageType, onSave } = effect;
      return saveOrHurt(game, say(turn, msg("battle.skill.harm", { hero, skill: ref("skill", key), target: nameOf(enemy) })), index, { power, save, dcStat, damageType, onSave }, rng);
    }
    case "gainCondition":
      return gainCondition(turn, "hero", effect);
    case "aim":
      return say(withEffects(turn, { aiming: true }), msg("battle.skill.aim", { hero }, "good"));
    default:
      return turn;
  }
}

/** The hero becomes the beast of their level, with its temporary HP, or themselves again. */
function shapeshift(turn: Turn, key: string, effect: EffectOf<"shapeshift">): Turn {
  const { name: hero, level } = turn.character;
  if (turn.effects.form) return say(withEffects(turn, { form: null }), msg("battle.skill.unshape", { hero }, "good"));
  const form = formAt(effect, level);
  if (form === undefined) return turn;
  const shaped = say(withEffects(turn, { form }), msg("battle.skill.shape", { hero, form: ref("enemy", form) }, "good"));
  return gainTempHp(shaped, key, (effect.perLevel ?? 0) * level);
}

function healSkill(game: GameData, before: Turn, key: string, effect: EffectOf<"heal">, rng: Rng): Turn {
  const c = before.character;
  const most = healLimit(effect, maxHp(game, c.stats, c.level));
  // Out of a pool, exactly what is missing; the pool pays it.
  const points = effect.points ? Math.min(most - c.hp, skillUsesLeft(game, c, before, key) ?? Infinity) : undefined;
  const turn = points === undefined ? before : withEffects(before, { used: spendUses(game, before.effects.used, lookup(game, "skills", key), points) });
  const power = points === undefined ? effectDice(effect, heroUser(game, c)) : { count: 0, sides: 0, bonus: points };
  if (!power) return turn;
  const diceRoll = rollDice(rng, power);
  const healed = heal(game, c, diceRoll);
  const character = { ...healed, hp: Math.max(Math.min(healed.hp, most), c.hp) };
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
export function heroSkill(game: GameData, before: Turn, key: string, target: SkillTarget, rng: Rng): Turn {
  const skill = lookup(game, "skills", key);
  const { cost, effects, hp } = skill;
  // A pool of points pays what it heals, and leaving a form is free.
  const free = effects.some((effect) => (effect.do === "heal" && effect.points) || (effect.do === "shapeshift" && before.effects.form));
  const used = free ? before.effects.used : spendUses(game, before.effects.used, skill);
  const costs = { bonus: { bonus: false }, action: { actions: before.budget.actions - 1 } };
  const paid = payHp(spend(withEffects(before, { used }), cost === "bonus" || cost === "action" ? costs[cost] : {}), hp);
  // A block that would do nothing now (healing at full HP) stays out; skillError refuses the skill if they all would.
  const useful = aimedEffects(game, before.enemies, key, target).filter(({ effect, index }) => !wasted(game, before.character, before, effect, index));
  return useful.reduce((turn, { effect, index }) => useEffect(game, turn, key, effect, index, rng), paid);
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

/** One hit of a spell that rolls to attack, or that always hits; `crit`: right after a critical blow. */
function spellHit(game: GameData, before: Turn, key: string, index: number, rng: Rng, afterCrit = false): Turn {
  const c = before.character;
  const enemy = before.enemies[index];
  const power = spellDice(game, c, key);
  if (!enemy || !power) return before;
  const names = { attacker: c.name, target: nameOf(enemy), spell: ref("spell", key) };
  const spell = lookup(game, "spells", key);
  const condition = spellCondition(spell);
  if (spell.roll === "none") {
    const thrown = afterCrit ? critDice(power) : power;
    const damage = rollDice(rng, thrown);
    return spellDamage(game, say(before, msg("battle.spell.hit", { ...names, damage, dice: formatDice(thrown), diceRoll: damage })), key, index, damage, rng, { crit: afterCrit });
  }
  const sought = seek(game, before, index, rng);
  const conditions = conditionAdvantage(game, sought.effects.heroConditions, sought.effects.conditions[index] ?? [], true);
  const advantage = combine(heroAdvantage(sought, index), conditions, spellEdge(game, sought.effects.heroConditions));
  const { turn: rolled, check, result } = inspireAttack(game, sought, rollAttack(game, rng, spellAttack(game, c), enemy.ac, undefined, advantage), rng);
  const turn = endByAttack(game, revealed(rolled), index);
  if (result === "miss") return say(turn, msg("battle.spell.miss", { ...names, ...check }, "warn"));
  const crit = result === "crit";
  const dice = crit ? critDice(power) : power;
  const damage = rollDice(rng, dice);
  const params = { ...names, damage, ...check, dice: formatDice(dice), diceRoll: damage };
  const hurt = spellDamage(game, say(turn, msg("battle.spell.strike", params, crit ? "warn" : "info")), key, index, damage, rng, { crit });
  const marked = condition !== undefined && isStanding(hurt.enemies, index) && !isConditionImmune(game, enemy, condition)
    ? say(withCondition(hurt, index, condition, true, { turns: 0, ...keptBy(spell) }), msg("battle.condition.start", { target: nameOf(enemy), condition }, "good"))
    : hurt;
  const { damageType } = spell;
  return extraDamages(game, marked, { index, crit, advantage, wounded: enemy.hp < enemy.maxHp, spell: true, damageType }, rng);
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
  const { hp, bonusAction, afterHit } = lookup(game, "spells", key);
  const { budget } = before;
  const cost = spellCost(game, before, key);
  const quick = budget.quickened === true && !bonusAction;
  const costly = quick ? "closed" : cost > 0 ? "cast" : budget.costly;
  const paid = spend(payMp(before, cost), { ...(bonusAction || quick ? { bonus: false } : { actions: budget.actions - 1 }), ...(quick && { quickened: false }), ...(costly && { costly }) });
  const hit = afterHit ? budget.hit : undefined;
  return castSpell(game, payHp(hit ? spend(paid, { hit: undefined }) : paid, hp), key, hit ? [hit.index] : targets, rng, { crit: hit?.crit });
}

/** An enemy has just hurt the hero: the first reaction spell with damage they know and can pay goes at it by itself (D&D's Hellish Rebuke). */
export function heroAnswer(game: GameData, before: Turn, index: number, rng: Rng): Turn {
  const c = before.character;
  if (c.hp <= 0 || before.effects.form || !isStanding(before.enemies, index) || !canReact(game, before)) return before;
  const key = spellsOf(game, c).find((id) => {
    const { reaction, shield, power, cost, hp = 0 } = lookup(game, "spells", id);
    return reaction && !shield && power !== undefined && c.mp >= cost && c.hp > hp;
  });
  if (key === undefined) return before;
  const { cost, hp } = lookup(game, "spells", key);
  const said = say(spend(payMp(before, cost), { reaction: false }), msg("battle.spell.answer", { hero: c.name, spell: ref("spell", key), cost }, "good"));
  return castSpell(game, payHp(said, hp), key, [index], rng, { announced: true });
}

const payMp = (turn: Turn, mp: number): Turn => ({ ...turn, character: { ...turn.character, mp: turn.character.mp - mp } });

/** The save of an enemy against what a spell with damage already rolled (`diceRoll`) does to it. */
function saveDamage(game: GameData, turn: Turn, key: string, i: number, power: Dice, diceRoll: number, rng: Rng): Turn {
  const { roll, onSave } = lookup(game, "spells", key);
  const enemy = turn.enemies[i];
  if (!enemy || roll === "attack" || roll === "none") return turn;
  const { check, saved } = conditionSave(game, turn, i, roll, heroSpellDc(game, turn), rng);
  const target = nameOf(enemy);
  if (saved && onSave === "none") return say(turn, msg("battle.spell.saved", { target, ...check }, "warn"));
  const damage = saved ? Math.floor(diceRoll / 2) : diceRoll;
  const params = { target, damage, ...check, dice: formatDice(power), diceRoll };
  return spellDamage(game, say(turn, saved ? msg("battle.spell.half", params) : msg("battle.spell.burst", params)), key, i, damage, rng, { share: saved ? 0.5 : 1 });
}

/** What others must reach to save from the hero's spells, with what their conditions add. */
const heroSpellDc = (game: GameData, { character, effects }: Turn): number => spellDc(game, character) + conditionSpellDc(game, effects.heroConditions);

/** The enemy at `index` ends its turn: a spell the hero keeps up that `lingers` hurts it again. */
export function linger(game: GameData, turn: Turn, index: number, rng: Rng): Turn {
  const key = turn.effects.concentration;
  if (!key || turn.character.hp <= 0 || !isStanding(turn.enemies, index)) return turn;
  const { lingers, maxTargets = Infinity } = lookup(game, "spells", key);
  const power = spellDice(game, turn.character, key);
  const reached = turn.enemies.flatMap((e, i) => (e.hp > 0 ? [i] : [])).slice(0, maxTargets);
  if (!lingers || !power || !reached.includes(index)) return turn;
  return saveDamage(game, say(turn, msg("battle.spell.lingers", { spell: ref("spell", key) })), key, index, power, rollDice(rng, power), rng);
}

/** What a spell already paid for does. `announced`: a line has already said who casts it; `crit`: it follows a critical blow. */
function castSpell(game: GameData, paid: Turn, key: string, targets: Targets, rng: Rng, { announced = false, crit = false }: { announced?: boolean; crit?: boolean } = {}): Turn {
  const [index] = targets;
  const spell = lookup(game, "spells", key);
  const { roll, maxTargets, target, heals, marks } = spell;
  const condition = spellCondition(spell);
  let turn = concentrate(game, paid, key);
  const hits = spellHits(game, turn.character, key);
  const c = turn.character;
  if (heals) return healSpell(game, turn, key, rng);

  if (marks) {
    const enemy = turn.enemies[index];
    if (enemy) turn = say(withEffects(turn, { marked: index }), msg("battle.spell.mark", { hero: c.name, target: nameOf(enemy), spell: ref("spell", key) }, "good"));
  }
  if (roll === "attack" || roll === "none") {
    for (let n = 0; n < hits && alive(turn.enemies).length > 0; n++) {
      const aimed = targets[Math.min(n, targets.length - 1)] ?? index;
      turn = spellHit(game, turn, key, isStanding(turn.enemies, aimed) ? aimed : firstAlive(turn.enemies), rng, crit);
    }
    return turn;
  }

  const standing = turn.enemies.flatMap((e, i) => (e.hp > 0 ? [i] : []));
  const aimed = target === "enemy" ? [index] : standing.slice(0, maxTargets);
  if (condition) {
    const dc = heroSpellDc(game, turn);
    for (const i of aimed) {
      const enemy = turn.enemies[i];
      if (!enemy || isConditionImmune(game, enemy, condition) || enemyHas(turn, i, condition)) continue;
      const { check, saved } = conditionSave(game, turn, i, roll, dc, rng);
      turn = saved
        ? say(turn, msg("battle.spell.resist", { target: nameOf(enemy), condition, ...check }, "warn"))
        : say(withCondition(turn, i, condition, true, { save: roll, dc, turns: 0, ...keptBy(spell) }), msg("battle.spell.condition", { hero: c.name, target: nameOf(enemy), condition, ...check }, "good"));
    }
    return turn;
  }
  const power = spellDice(game, c, key);
  if (!power) return turn;

  // The damage is rolled once for everyone, as in D&D.
  const diceRoll = rollDice(rng, power);
  if (!announced) turn = say(turn, msg("battle.spell.cast", { hero: c.name, spell: ref("spell", key) }));
  return aimed.reduce((t, i) => saveDamage(game, t, key, i, power, diceRoll, rng), turn);
}
