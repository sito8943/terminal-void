// What the hero's skills and spells do: each effect, on whoever it reaches. Costs are paid before (hero.ts).

import { heal } from "../character";
import { hasCheck, rollCheck } from "../checks";
import { critDice, formatDice, rollDice } from "../dice";
import type { Effect, Harm, Healing, Hide, Shapeshift, Source } from "../effects/types";
import { isUsed, toOf } from "../effects/moments";
import { effectDice, effectsOf, formAt, healLimit, heroUser, reach, wasted, type Aim } from "../effects/utils";
import { lookup, type GameData } from "../game-data";
import { msg, nameOf, namesOf, ref } from "../messages";
import type { Rng } from "../rng";
import { skillUsesLeft, spendUses } from "../skills/utils";
import { hitsAt, spellPower } from "../spells/utils";
import { maxHp, spellAttack, spellDc } from "../stats";
import type { Dice } from "../types";
import { keepFocus, keptBy } from "./concentration";
import { checkEdge, combine, conditionAdvantage, conditionSpellDc, endByAttack, gainCondition, skillDc, spellEdge, type Holder } from "./conditions";
import { gainTempHp } from "./damage";
import { inspireAttack } from "./inspire";
import { alwaysHit, curse, driveAway, land, saveOrHarm, type Blow, type User } from "./landing";
import { extraDamages, heroAdvantage, revealed, seek } from "./strikes";
import type { Turn } from "./types";
import { alive, firstAlive, isStanding, rollAttack, say, spend, withEffects } from "./utils";

/** A use of a skill or a spell, as each of its effects sees it. */
interface Use {
  source: Source;
  aim: Aim;
  /** A line has already said who uses it. */
  announced?: boolean;
  /** It follows a critical blow: twice the dice of what always lands. */
  crit?: boolean;
}

/** Everything a skill or a spell already paid for does, in order. `before`: the hero as they chose it, which says what would be useless. */
export function heroEffects(game: GameData, paid: Turn, use: Use, rng: Rng, before: Pick<Turn, "character" | "budget">): Turn {
  const effects = effectsOf(game, use.source).filter(isUsed);
  const done = effects.reduce((turn, effect) => {
    // One that would do nothing now (healing at full HP) stays out.
    const reached = reach(effect, turn.enemies, use.aim).filter((index) => wasted(game, before.character, { ...turn, budget: before.budget }, use.source, effect, index) === null);
    return reached.length > 0 ? useEffect(game, turn, use, effect, reached, rng) : turn;
  }, paid);
  // What is for everyone may hurt the hero too, and make them lose the spell they keep up.
  return effects.some((effect) => toOf(effect) === "all") ? keepFocus(game, paid, done, rng) : done;
}

/** One effect on everyone it reaches (-1: the hero). Passive ones work by themselves. */
function useEffect(game: GameData, turn: Turn, use: Use, effect: Effect, reached: readonly number[], rng: Rng): Turn {
  const { source } = use;
  const hero = turn.character.name;
  const each = (act: (now: Turn, index: number) => Turn): Turn => reached.reduce(act, turn);
  switch (effect.do) {
    case "damage":
      return effect.when === "hit" || effect.when === "miss" ? turn : harm(game, turn, use, effect, reached, rng);
    case "heal":
      return effect.when === "hit" ? turn : healHero(game, turn, source, effect, rng);
    case "condition":
      return toOf(effect) === "self" ? gainCondition(turn, "hero", effect.condition, { turns: 0, ...keptBy(game, source) }) : each((now, index) => curse(game, now, holderAt(index), source, effect, heroUses(game), rng));
    case "runAway":
      return effect.when === "hit" ? turn : each((now, index) => driveAway(game, now, holderAt(index), source, effect, heroUses(game), rng));
    case "mark":
      return each((now, index) => {
        const target = nameOf(now.enemies[index]!);
        return say(withEffects(now, { marked: index }), source.ref === "spell" ? msg("battle.spell.mark", { hero, target, spell: source }, "good") : msg("battle.skill.mark", { hero, target }, "good"));
      });
    case "moreActions":
      if (effect.spell !== undefined) return say(spend(turn, { quickened: true }), msg("battle.skill.quicken", { hero, skill: source }, "good"));
      return say(spend(turn, { actions: turn.budget.actions + (effect.count ?? 1) }), msg("battle.skill.surge", { hero }, "good"));
    case "roll": {
      const dice = effectDice(effect, heroUser(game, turn.character));
      if (!dice) return say(withEffects(turn, { aiming: true }), msg("battle.skill.aim", { hero }, "good"));
      return say(withEffects(turn, { inspired: { by: source, dice } }), msg("battle.skill.inspire", { hero, skill: source, dice: formatDice(dice) }, "good"));
    }
    case "moreAttacks": {
      if (effect.when === "hit" || effect.when === "always") return turn;
      const { count, damageType } = effect;
      const damage = effectDice(effect, heroUser(game, turn.character));
      const more = damage ? { unarmed: { count: (turn.budget.unarmed?.count ?? 0) + count, damage, damageType } } : { attacks: turn.budget.attacks + count };
      return say(spend(turn, more), msg("battle.skill.attacks", { hero, skill: source, count }, "good"));
    }
    case "shapeshift":
      return shapeshift(turn, source, effect);
    case "hide":
      return hide(game, turn, effect, rng);
    default:
      return turn;
  }
}

/** What an effect rolls for the hero; those of a spell grow with it. */
const powerOf = (game: GameData, { character }: Turn, { ref: kind, id }: Source, effect: Effect): Dice | null =>
  kind === "spell" ? spellPower(game, character, id, effect) : effectDice(effect, heroUser(game, character));

/** The hero as the user of an effect. Others save against 8 + the modifier of its stat + proficiency, or against the save DC of their spells, with what their conditions add. */
const heroUses = (game: GameData): User => ({
  who: "hero",
  dc: ({ character, effects }, stat) => (stat === undefined ? spellDc(game, character) + conditionSpellDc(game, effects.heroConditions) : skillDc(game, character, stat)),
});

/** Where `reach` says -1, the hero. */
const holderAt = (index: number): Holder => (index < 0 ? "hero" : index);

/** Hurts the ones at `reached`: each one saves, or the hits land on them. */
function harm(game: GameData, turn: Turn, use: Use, effect: Harm, reached: readonly number[], rng: Rng): Turn {
  const { source, aim, announced, crit = false } = use;
  const power = powerOf(game, turn, source, effect);
  if (!power) return turn;
  const { save } = effect;
  const enemies = reached.filter((index) => index >= 0);
  if (save !== undefined) {
    const diceRoll = rollDice(rng, power);
    const hero = turn.character.name;
    const said = source.ref === "spell" ? msg("battle.spell.cast", { hero, spell: source }) : msg("battle.skill.harm", { hero, skill: source, target: namesOf(enemies.map((index) => turn.enemies[index]!)) });
    const blow: Blow = { source, effect, power, user: heroUses(game) };
    return reached.reduce((now, index) => saveOrHarm(game, now, holderAt(index), blow, save, () => diceRoll, rng), announced ? turn : say(turn, said));
  }
  const hits = source.ref === "spell" ? hitsAt(game, lookup(game, "spells", source.id), effect, turn.character.level) : (effect.hits ?? 1);
  const struck = enemies.reduce((start, first) => {
    let now = start;
    // Each hit can have its own target; if that one has fallen, it goes to the next enemy.
    const targets = toOf(effect) === "enemy" && aim !== "hero" ? aim : [first];
    for (let n = 0; n < hits && alive(now.enemies).length > 0; n++) {
      const aimed = targets[Math.min(n, targets.length - 1)] ?? first;
      now = strike(game, now, use, effect, power, isStanding(now.enemies, aimed) ? aimed : firstAlive(now.enemies), rng);
    }
    return now;
  }, turn);
  if (enemies.length === reached.length) return struck;
  // It is for everyone: the hero too, and nobody rolls to attack themselves.
  const blow: Blow = { source, effect, power: crit ? critDice(power) : power, user: heroUses(game) };
  return Array.from({ length: hits }).reduce<Turn>((now) => alwaysHit(game, now, "hero", blow, rng, crit), struck);
}

/** One hit that rolls to attack, or that always lands. */
function strike(game: GameData, before: Turn, { source, crit: afterCrit = false }: Use, effect: Harm, power: Dice, index: number, rng: Rng): Turn {
  const { character: c, enemies } = before;
  const enemy = enemies[index];
  if (!enemy) return before;
  const user = heroUses(game);
  if (effect.roll !== "attack") return alwaysHit(game, before, index, { source, effect, power: afterCrit ? critDice(power) : power, user }, rng, afterCrit);
  const names = { attacker: c.name, target: nameOf(enemy), spell: source };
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
  const hurt = land(game, say(turn, msg("battle.spell.strike", params, crit ? "warn" : "info")), index, { source, effect, power, user }, damage, rng, { crit });
  return extraDamages(game, hurt, { index, crit, advantage, wounded: enemy.hp < enemy.maxHp, spell: true, damageType: effect.damageType }, rng);
}

/** The hero becomes the beast of their level, with its temporary HP, or themselves again. */
function shapeshift(turn: Turn, source: Source, effect: Shapeshift): Turn {
  const { name: hero, level } = turn.character;
  if (turn.effects.form) return say(withEffects(turn, { form: null }), msg("battle.skill.unshape", { hero }, "good"));
  const form = formAt(effect, level);
  if (form === undefined) return turn;
  const shaped = say(withEffects(turn, { form }), msg("battle.skill.shape", { hero, form: ref("enemy", form) }, "good"));
  return gainTempHp(shaped, source, (effect.perLevel ?? 0) * level);
}

/** The hero gets HP back: what it rolls, or out of a pool, exactly what is missing. */
function healHero(game: GameData, before: Turn, source: Source, effect: Healing, rng: Rng): Turn {
  const c = before.character;
  const most = healLimit(effect, maxHp(game, c.stats, c.level));
  // The pool pays it.
  const points = effect.points ? Math.min(most - c.hp, skillUsesLeft(game, c, before, source.id) ?? Infinity) : undefined;
  const turn = points === undefined ? before : withEffects(before, { used: spendUses(game, before.effects.used, lookup(game, "skills", source.id), points) });
  const power = points === undefined ? powerOf(game, before, source, effect) : { count: 0, sides: 0, bonus: points };
  if (!power) return turn;
  const diceRoll = rollDice(rng, power);
  if (effect.temporary) return gainTempHp(turn, source, diceRoll);
  const healed = heal(game, c, diceRoll);
  const character = { ...healed, hp: Math.max(Math.min(healed.hp, most), c.hp) };
  const said = { hero: c.name, hp: character.hp - c.hp, dice: formatDice(power), diceRoll };
  return say({ ...turn, character }, source.ref === "spell" ? msg("battle.spell.heal", { ...said, spell: source }, "good") : msg("battle.skill.heal", { ...said, skill: source }, "good"));
}

function hide(game: GameData, turn: Turn, effect: Hide, rng: Rng): Turn {
  if (!hasCheck(game, effect.check)) return turn;
  const hero = turn.character.name;
  const { success, ...check } = rollCheck(game, turn.character, effect.check, rng, alive(turn.enemies), effect.target, checkEdge(game, turn.effects.heroConditions));
  if (!success) return say(turn, msg("battle.skill.hideFail", { hero, ...check }, "warn"));
  return say(withEffects(turn, { hidden: true, hideTotal: check.roll + check.bonus }), msg("battle.skill.hide", { hero, ...check }, "good"));
}

/** The enemy at `index` ends its turn: a spell the hero keeps up may hurt it again (D&D's Spirit Guardians). */
export function linger(game: GameData, turn: Turn, index: number, rng: Rng): Turn {
  const key = turn.effects.concentration;
  if (!key) return turn;
  const source: Source = { ref: "spell", id: key };
  return effectsOf(game, source).reduce((now, effect) => {
    if (effect.do !== "damage" || effect.when !== "turnEnd" || now.character.hp <= 0 || !reach(effect, now.enemies, [index]).includes(index)) return now;
    return harm(game, say(now, msg("battle.spell.lingers", { spell: source })), { source, aim: [index], announced: true }, effect, [index], rng);
  }, turn);
}
