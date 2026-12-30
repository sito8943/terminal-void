// What conditions do when the turn of whoever has them starts: their damage, the ones that end now, the saves against the
// ones that last, and whether the turn is lost.

import { formatDice, rollDice } from "../dice";
import type { GameData } from "../game-data";
import { msg } from "../messages";
import type { Rng } from "../rng";
import type { Condition } from "../types";
import { conditionOf, conditionSave, conditionsOn, holderName, lastingOn, skipsTurn, withCondition, type Holder } from "./conditions";
import { keepFocus } from "./concentration";
import { CONDITION_TURNS } from "./constants";
import { hurtEnemy, hurtHero } from "./damage";
import type { Turn } from "./types";
import { say } from "./utils";

const isUp = (turn: Turn, who: Holder): boolean => (who === "hero" ? turn.character.hp > 0 : (turn.enemies[who]?.hp ?? 0) > 0);

/** The damage of a condition that `hurts` (a game's Burning), with its damage type. */
function hurtBy(game: GameData, turn: Turn, who: Holder, condition: Condition, rng: Rng): Turn {
  const { hurts } = conditionOf(game, condition);
  const target = holderName(turn, who);
  if (!hurts || target === undefined || !isUp(turn, who)) return turn;
  const damage = rollDice(rng, hurts.dice);
  const told = say(turn, msg("battle.condition.hurts", { target, condition, damage, dice: formatDice(hurts.dice), diceRoll: damage }, who === "hero" ? "bad" : "good"));
  return who === "hero" ? keepFocus(game, told, hurtHero(game, told, damage, hurts.damageType).turn, rng) : hurtEnemy(game, told, who, damage, rng, hurts.damageType);
}

/** How many of its turns it lasts at most: its own `turns`, else CONDITION_TURNS for one that ends with a save. */
function limitOf(game: GameData, condition: Condition): number {
  const ends = conditionOf(game, condition).ends ?? [];
  const turns = ends.flatMap((end) => (typeof end === "object" ? [end.turns] : []));
  if (turns.length > 0) return Math.min(...turns);
  return ends.includes("save") ? CONDITION_TURNS : Infinity;
}

/** One condition at the start of the turn: it ends at once (`ownTurn`, unless the turn is lost), by a save, turns into another, or when its turns run out. */
function endOrLast(game: GameData, turn: Turn, who: Holder, condition: Condition, skips: boolean, rng: Rng): Turn {
  const target = holderName(turn, who);
  if (target === undefined || !conditionsOn(turn, who).includes(condition)) return turn;
  const ends = conditionOf(game, condition).ends ?? [];
  const [good, bad] = who === "hero" ? (["good", "bad"] as const) : ([undefined, undefined] as const);
  // A prone one stands up, if it can move.
  if (ends.includes("ownTurn") && !skips) return say(withCondition(turn, who, condition, false), msg("battle.condition.end", { target, condition }));
  const lasting = lastingOn(turn, who)[condition] ?? { turns: 0 };
  const turns = lasting.turns + 1;
  const over = turns >= limitOf(game, condition);
  const { save, dc, becomes, ...rest } = lasting;
  if (becomes !== undefined && save !== undefined && dc !== undefined) {
    const { turn: rolled, check, saved } = conditionSave(game, turn, who, save, dc, rng);
    const free = withCondition(rolled, who, condition, false);
    if (saved) return say(free, msg("battle.condition.end", { target, condition, ...check }, good));
    // That was the last save.
    return say(withCondition(free, who, becomes, true, { ...rest, turns: 0 }), msg("battle.condition.gain", { target, condition: becomes, ...check }, who === "hero" ? "bad" : "good"));
  }
  if (ends.includes("save") && save !== undefined && dc !== undefined) {
    const { turn: rolled, check, saved } = conditionSave(game, turn, who, save, dc, rng);
    const params = { target, condition, ...check };
    if (saved || over) return say(withCondition(rolled, who, condition, false), msg("battle.condition.end", params, good));
    return say(withCondition(rolled, who, condition, true, { ...lasting, turns }), msg("battle.condition.stays", params, bad));
  }
  if (over) return say(withCondition(turn, who, condition, false), msg("battle.condition.end", { target, condition }, good));
  return withCondition(turn, who, condition, true, { ...lasting, turns });
}

/** The start of the turn of the hero or an enemy, as far as its conditions go. `skips`: it loses this turn (paralyzed), even if it got free now. */
export function conditionsAtStart(game: GameData, before: Turn, who: Holder, rng: Rng): { turn: Turn; skips: boolean } {
  const hurt = conditionsOn(before, who).reduce((t, condition) => hurtBy(game, t, who, condition, rng), before);
  const skips = skipsTurn(game, conditionsOn(hurt, who));
  if (!isUp(hurt, who)) return { turn: hurt, skips: true };
  const turn = conditionsOn(hurt, who).reduce((t, condition) => endOrLast(game, t, who, condition, skips, rng), hurt);
  return { turn, skips };
}
