// The spell the hero keeps up: one at a time, until they cast another, lose a turn, or are hurt and fail the save.

import type { Source } from "../effects/types";
import { lookup, type GameData } from "../game-data";
import { msg, ref, type SaveRoll } from "../messages";
import type { Rng } from "../rng";
import { conditionSave, lastingOn, skipsTurn, withCondition } from "./conditions";
import type { ConditionSave, Turn } from "./types";
import { say, withEffects } from "./utils";

/** D&D: the save is against 10, or half of the damage if that is more, 30 at most. */
const focusDc = (damage: number): number => Math.min(Math.max(10, Math.floor(damage / 2)), 30);

/** What a condition remembers of the spell that left it, when the hero has to keep that one up. */
export const keptBy = (game: GameData, { ref: kind, id }: Source): Pick<ConditionSave, "spell"> => (kind === "spell" && lookup(game, "spells", id).concentration ? { spell: id } : {});

/** The spell the hero keeps up ends, with the mark and the conditions it left. `check`: the save they failed. */
export function endConcentration(game: GameData, turn: Turn, check?: SaveRoll): Turn {
  const key = turn.effects.concentration;
  if (!key) return turn;
  const marks = lookup(game, "spells", key).effects.some((effect) => effect.do === "mark");
  const free = withEffects(turn, { concentration: null, ...(marks && { marked: null }) });
  // The same condition from something else (a shove) stays.
  const left = (["hero", ...free.enemies.keys()] as const).flatMap((who) => Object.entries(lastingOn(free, who)).flatMap(([condition, lasting]) => (lasting?.spell === key ? [{ who, condition }] : [])));
  const cleared = left.reduce((now, { who, condition }) => withCondition(now, who, condition, false), free);
  return say(cleared, msg("battle.concentration.end", { hero: turn.character.name, spell: ref("spell", key), ...check }, "warn"));
}

/** The hero starts to keep this spell up, in place of the one they had. Nothing changes if it is the same. */
export function concentrate(game: GameData, turn: Turn, key: string): Turn {
  if (!lookup(game, "spells", key).concentration || turn.effects.concentration === key) return turn;
  return withEffects(endConcentration(game, turn), { concentration: key });
}

const lifeOf = ({ character, effects }: Turn): number => character.hp + (effects.tempHp ?? 0);

/** The hero lost HP, their own or temporary ones, between these two moments. */
export const wasHurt = (before: Turn, after: Turn): boolean => lifeOf(after) < lifeOf(before);

/** After an attack or a spell at the hero: one who loses their turns drops the spell, and one who was hurt saves to keep it (`rules.concentration`). */
export function keepFocus(game: GameData, before: Turn, after: Turn, rng: Rng): Turn {
  const key = after.effects.concentration;
  if (!key || after.character.hp <= 0) return after;
  if (skipsTurn(game, after.effects.heroConditions)) return endConcentration(game, after);
  const { concentration } = game.rules;
  const damage = lifeOf(before) - lifeOf(after);
  if (!concentration || damage <= 0) return after;
  const { turn, check, saved } = conditionSave(game, after, "hero", concentration.save, focusDc(damage), rng);
  return saved ? say(turn, msg("battle.concentration.stays", { hero: turn.character.name, spell: ref("spell", key), ...check }, "good")) : endConcentration(game, turn, check);
}
