import { createItem, gainXp, restoreMp, takeDamage } from "../character";
import { rollCheck } from "../checks";
import { d20, dice, formatDice, rollDice } from "../dice";
import type { GameData } from "../game-data";
import { fail, line, msg, ref } from "../messages";
import { levelUpMessages } from "../progress";
import type { Rng } from "../rng";
import { isCaster } from "../spells";
import { halfLevel, maxMp, xpToNextLevel } from "../stats";
import type { StepResult } from "../step/types";
import type { Character, GameState } from "../types";
import { chestHurtDice, chestHurtMax, featureHere, useUp } from "./utils";

/** Tries to force the room's chest: a potion or gold, once. A failure hurts, but the hero can try again. */
export function force(game: GameData, state: GameState, c: Character, rng: Rng): StepResult {
  if (featureHere(game, state) !== "chest") return fail(state, line("error.noChest", "error"));
  if (c.hp <= chestHurtMax(game, c)) return fail(state, msg("error.tooHurt", { hp: chestHurtMax(game, c) }, "warn"));

  const { success, ...check } = rollCheck(game, c, "force", rng);
  if (!success) {
    const hurt = chestHurtDice(game, c);
    const damage = rollDice(rng, hurt);
    const message = msg("chest.fail", { damage, ...check, dice: formatDice(hurt), diceRoll: damage }, "bad");
    return { state: { ...state, character: takeDamage(c, damage) }, messages: [message] };
  }

  const opened = msg("chest.opened", check, "good");
  if (d20(rng) >= game.rules.chestPotionRoll) {
    const potion = createItem(game, game.potionItem);
    const character = { ...c, inventory: [...c.inventory, potion] };
    return { state: { ...useUp(state), character }, messages: [opened, msg("chest.potion", { item: ref("item", potion.id) }, "warn")] };
  }
  const gold = rollDice(rng, game.rules.chestGoldDice);
  const character = { ...c, gold: c.gold + gold };
  const found = msg("chest.gold", { gold, total: character.gold, dice: formatDice(game.rules.chestGoldDice), diceRoll: gold }, "warn");
  return { state: { ...useUp(state), character }, messages: [opened, found] };
}

/** Tries to read the room's inscription, only once: MP for casters, XP for the rest. */
export function decipher(game: GameData, state: GameState, c: Character, rng: Rng): StepResult {
  if (featureHere(game, state) !== "inscription") return fail(state, line("error.noInscription", "error"));
  const caster = isCaster(game, c);
  if (caster && c.mp >= maxMp(game, c.stats, c.level)) return fail(state, line("inscription.manaFull", "warn"));

  const { success, ...check } = rollCheck(game, c, "decipher", rng);
  if (!success) return { state: useUp(state), messages: [msg("inscription.fail", check, "bad")] };

  const read = msg("inscription.read", check, "good");
  if (caster) {
    const mana = dice(halfLevel(c.level), game.rules.inscriptionManaSides);
    const diceRoll = rollDice(rng, mana);
    const character = restoreMp(game, c, diceRoll);
    const gained = msg("inscription.mana", { mp: character.mp - c.mp, dice: formatDice(mana), diceRoll }, "good");
    return { state: { ...useUp(state), character }, messages: [read, gained] };
  }
  const needed = xpToNextLevel(game, c.level);
  const xp = Number.isFinite(needed) ? Math.floor(needed * game.rules.inscriptionXpShare) : 0;
  const character = gainXp(game, c, xp);
  return { state: { ...useUp(state), character }, messages: [read, msg("inscription.xp", { xp }, "good"), ...levelUpMessages(game, c, character)] };
}
