import { applyItem } from "../character";
import { formatDice } from "../dice";
import type { GameData } from "../game-data";
import { line, msg, ref } from "../messages";
import type { Rng } from "../rng";
import { maxHp, maxMp } from "../stats";
import type { Character, Potion, Message } from "../types";
import type { Drunk } from "./types";

/** Something the item restores isn't full, so it wouldn't be wasted. */
export const canUseItem = (game: GameData, c: Character, { effect }: Potion): boolean =>
  (!!effect.hp && c.hp < maxHp(game, c.stats, c.level)) || (!!effect.mp && c.mp < maxMp(game, c.stats, c.level));

/** The item restores MP that this hero can have (or restores nothing else). */
const forMp = (game: GameData, c: Character, { effect }: Potion): boolean => !!effect.mp && (!effect.hp || maxMp(game, c.stats, c.level) > 0);

/** Why an item that can't be used now would be wasted. */
export function itemWasted(game: GameData, c: Character, item: Potion): Message {
  if (!forMp(game, c, item)) return line("inventory.hpFull", "warn");
  return line(item.effect.hp ? "inventory.hpMpFull" : "inventory.mpFull", "warn");
}

/** Uses up the item at `index` of the bag, rolling what it restores. */
export function drink(game: GameData, c: Character, item: Potion, index: number, rng: Rng): { character: Character; drunk: Drunk } {
  const { character: restored, hpRoll, mpRoll } = applyItem(game, c, item, rng);
  const character = { ...restored, inventory: c.inventory.filter((_, i) => i !== index) };
  const hp = { amount: character.hp - c.hp, dice: item.effect.hp ? formatDice(item.effect.hp) : "", diceRoll: hpRoll };
  if (!forMp(game, c, item)) return { character, drunk: { hp } };
  const mp = { amount: character.mp - c.mp, dice: item.effect.mp ? formatDice(item.effect.mp) : "", diceRoll: mpRoll };
  return { character, drunk: item.effect.hp ? { hp, mp } : { mp } };
}

/** The line for an item used out of battle. */
export function usedMessage({ id }: Potion, drunk: Drunk): Message {
  const item = ref("item", id);
  if (!drunk.mp) return msg("inventory.used", { item, hp: drunk.hp.amount, dice: drunk.hp.dice, diceRoll: drunk.hp.diceRoll }, "good");
  const mana = { item, mp: drunk.mp.amount, mpDice: drunk.mp.dice, mpRoll: drunk.mp.diceRoll };
  if (!drunk.hp) return msg("inventory.used.mp", mana, "good");
  return msg("inventory.used.both", { ...mana, hp: drunk.hp.amount, dice: drunk.hp.dice, diceRoll: drunk.hp.diceRoll }, "good");
}

/** The line for an item drunk in battle. */
export function potionMessage(hero: string, { id }: Potion, drunk: Drunk): Message {
  const item = ref("item", id);
  if (!drunk.mp) return msg("battle.potion", { hero, item, hp: drunk.hp.amount, dice: drunk.hp.dice, diceRoll: drunk.hp.diceRoll });
  const mana = { hero, item, mp: drunk.mp.amount, mpDice: drunk.mp.dice, mpRoll: drunk.mp.diceRoll };
  if (!drunk.hp) return msg("battle.potion.mp", mana);
  return msg("battle.potion.both", { ...mana, hp: drunk.hp.amount, dice: drunk.hp.dice, diceRoll: drunk.hp.diceRoll });
}
