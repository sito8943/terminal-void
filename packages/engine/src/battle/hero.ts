// The hero uses their skills and spells: what each one costs is paid here; battle.ts checks it first, and heroEffects.ts does the rest.

import type { AimTarget, Source } from "../effects/types";
import { isUsed } from "../effects/moments";
import { type Aim } from "../effects/utils";
import { lookup, type GameData } from "../game-data";
import { msg } from "../messages";
import type { Rng } from "../rng";
import { spendUses } from "../skills/utils";
import { spellCost, spellsOf } from "../spells/utils";
import { concentrate } from "./concentration";
import { canReact } from "./conditions";
import { heroEffects } from "./heroEffects";
import type { Turn } from "./types";
import { isStanding, say, spend, withEffects } from "./utils";

/** The hero pays a skill or a spell with HP (skillError and spellError made sure they have more). */
function payHp(turn: Turn, hp: number | undefined): Turn {
  if (!hp) return turn;
  const character = { ...turn.character, hp: turn.character.hp - hp };
  return say({ ...turn, character }, msg("battle.paysHp", { hero: character.name, hp }, "warn"));
}

const payMp = (turn: Turn, mp: number): Turn => ({ ...turn, character: { ...turn.character, mp: turn.character.mp - mp } });

/** Uses a feature the hero can use (see skillError): pays its cost and counts the use. */
export function heroSkill(game: GameData, before: Turn, key: string, target: AimTarget, rng: Rng): Turn {
  const skill = lookup(game, "skills", key);
  const { cost, effects, hp } = skill;
  // A pool of points pays what it heals, and leaving a form is free.
  const free = effects.some((effect) => (effect.do === "heal" && "points" in effect && effect.points) || (effect.do === "shapeshift" && before.effects.form));
  const used = free ? before.effects.used : spendUses(game, before.effects.used, skill);
  const costs = { bonus: { bonus: false }, action: { actions: before.budget.actions - 1 } };
  const paid = payHp(spend(withEffects(before, { used }), cost === "bonus" || cost === "action" ? costs[cost] : {}), hp);
  return heroEffects(game, paid, { source: { ref: "skill", id: key }, aim: target === "hero" ? target : [target] }, rng, before);
}

/** Pays the action (or the bonus action) and the MP and casts a spell the hero can cast (see spellError). Only spells with several hits use more than one target. */
export function heroSpell(game: GameData, before: Turn, key: string, aim: Aim, rng: Rng): Turn {
  const { hp, bonusAction, afterHit } = lookup(game, "spells", key);
  const { budget } = before;
  const cost = spellCost(game, before, key);
  const quick = budget.quickened === true && !bonusAction;
  const costly = quick ? "closed" : cost > 0 ? "cast" : budget.costly;
  const paid = spend(payMp(before, cost), { ...(bonusAction || quick ? { bonus: false } : { actions: budget.actions - 1 }), ...(quick && { quickened: false }), ...(costly && { costly }) });
  const hit = afterHit ? budget.hit : undefined;
  const ready = concentrate(game, payHp(hit ? spend(paid, { hit: undefined }) : paid, hp), key);
  return heroEffects(game, ready, { source: { ref: "spell", id: key }, aim: hit ? [hit.index] : aim, crit: hit?.crit === true }, rng, before);
}

/** An enemy has just hurt the hero: the first reaction spell for it they know and can pay goes at it by itself (D&D's Hellish Rebuke). */
export function heroAnswer(game: GameData, before: Turn, index: number, rng: Rng): Turn {
  const c = before.character;
  if (c.hp <= 0 || before.effects.form || !isStanding(before.enemies, index) || !canReact(game, before)) return before;
  const key = spellsOf(game, c).find((id) => {
    const { reaction, effects, cost, hp = 0 } = lookup(game, "spells", id);
    return reaction && effects.some(isUsed) && c.mp >= cost && c.hp > hp;
  });
  if (key === undefined) return before;
  const { cost, hp } = lookup(game, "spells", key);
  const source: Source = { ref: "spell", id: key };
  const said = say(spend(payMp(before, cost), { reaction: false }), msg("battle.spell.answer", { hero: c.name, spell: source, cost }, "good"));
  const ready = concentrate(game, payHp(said, hp), key);
  return heroEffects(game, ready, { source, aim: [index], announced: true }, rng, before);
}
