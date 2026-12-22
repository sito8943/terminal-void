import { createItem, gainXp, restoreMp, takeDamage } from "../character";
import { rollCheck } from "../checks";
import { CHEST_GOLD_DICE, CHEST_POTION_ROLL, INSCRIPTION_MANA_EXTRA_DICE, INSCRIPTION_MANA_SIDES, INSCRIPTION_XP_SHARE } from "../data";
import { d20, dice, formatDice, rollDice } from "../dice";
import { fail, line, msg, ref } from "../messages";
import type { Rng } from "../rng";
import { isCaster } from "../spells";
import { maxMp, xpToNextLevel } from "../stats";
import type { StepResult } from "../step/types";
import type { Character, GameState } from "../types";
import { chestHurtDice, chestHurtMax, featureHere, useUp } from "./utils";

/** Tries to force the room's chest: a potion or gold, once. A failure hurts, but the hero can try again. */
export function force(state: GameState, c: Character, rng: Rng): StepResult {
  if (featureHere(state) !== "chest") return fail(state, line("error.noChest", "error"));
  if (c.hp <= chestHurtMax(c)) return fail(state, msg("error.tooHurt", { hp: chestHurtMax(c) }, "warn"));

  const { success, ...check } = rollCheck(c, "force", rng);
  if (!success) {
    const hurt = chestHurtDice(c);
    const damage = rollDice(rng, hurt);
    const message = msg("chest.fail", { damage, ...check, dice: formatDice(hurt), diceRoll: damage }, "bad");
    return { state: { ...state, character: takeDamage(c, damage) }, messages: [message] };
  }

  const opened = msg("chest.opened", check, "good");
  if (d20(rng) >= CHEST_POTION_ROLL) {
    const potion = createItem("potion");
    const character = { ...c, inventory: [...c.inventory, potion] };
    return { state: { ...useUp(state), character }, messages: [opened, msg("chest.potion", { item: ref("item", potion.id) }, "warn")] };
  }
  const gold = rollDice(rng, CHEST_GOLD_DICE);
  const character = { ...c, gold: c.gold + gold };
  const found = msg("chest.gold", { gold, total: character.gold, dice: formatDice(CHEST_GOLD_DICE), diceRoll: gold }, "warn");
  return { state: { ...useUp(state), character }, messages: [opened, found] };
}

/** Tries to read the room's inscription, only once: MP for casters, XP for the rest. */
export function decipher(state: GameState, c: Character, rng: Rng): StepResult {
  if (featureHere(state) !== "inscription") return fail(state, line("error.noInscription", "error"));
  const caster = isCaster(c);
  if (caster && c.mp >= maxMp(c.stats, c.level)) return fail(state, line("inscription.manaFull", "warn"));

  const { success, ...check } = rollCheck(c, "decipher", rng);
  if (!success) return { state: useUp(state), messages: [msg("inscription.fail", check, "bad")] };

  const read = msg("inscription.read", check, "good");
  if (caster) {
    const mana = dice(c.level + INSCRIPTION_MANA_EXTRA_DICE, INSCRIPTION_MANA_SIDES);
    const diceRoll = rollDice(rng, mana);
    const character = restoreMp(c, diceRoll);
    const gained = msg("inscription.mana", { mp: character.mp - c.mp, dice: formatDice(mana), diceRoll }, "good");
    return { state: { ...useUp(state), character }, messages: [read, gained] };
  }
  const xp = Math.floor(xpToNextLevel(c.level) * INSCRIPTION_XP_SHARE);
  const character = gainXp(c, xp);
  const levelUp = character.level > c.level ? [msg("battle.levelUp", { level: character.level }, "good")] : [];
  return { state: { ...useUp(state), character }, messages: [read, msg("inscription.xp", { xp }, "good"), ...levelUp] };
}
