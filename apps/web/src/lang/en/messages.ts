import { diceLead, diceText } from "../format";
import type { MessageTexts } from "../types";

export const messages: MessageTexts = {
  "game.welcome": ({ hero, class: cls }) => `Welcome, ${hero} the ${cls}...`,
  "game.waiting": () => "The terminal void has been waiting for you.",
  "game.carry": ({ weapon, potions }) => `You carry a ${weapon} and ${potions} potions. Use them wisely.`,
  "game.begins": () => "Your adventure begins now.",

  "error.noCharacter": () => "No character yet. Start a new game first.",
  "error.inBattle": () => "You can't do that in the middle of a battle!",
  "error.notInBattle": () => "There is nothing to fight here.",
  "error.unknownClass": ({ class: cls }) => `Unknown class: ${cls}`,
  "error.nameEmpty": () => "Characters can't have an empty name. Come on, don't be shy!",
  "error.nameShort": ({ min }) => `Too short! Your name needs at least ${min} letters.`,
  "error.nameLetters": () => "Names can only contain letters and spaces. No funny symbols, please!",
  "error.noSuchItem": () => "There is no such item in your bag.",
  "error.inCamp": () => "You're camping. Break camp first.",
  "error.notCamping": () => "You need to set up camp first.",
  "error.notForSale": () => "The shop doesn't sell that to you.",
  "error.notEnoughGold": ({ price }) => `Not enough gold. You need ${price} gold.`,

  "explore.roll": ({ roll }) => `🎲 Exploration roll: ${roll}`,
  "explore.surprise.1": () => "Something leaps at you from the dark!",
  "explore.surprise.appears": ({ enemy }) => `A ${enemy} ambushes you!`,
  "explore.battle.1": () => "A shadow moves between the lines of code...",
  "explore.battle.2": () => "Something hostile blocks your path.",
  "explore.battle.appears": ({ enemy }) => `A ${enemy} appears! Prepare for battle!`,
  "explore.treasure.1": () => "Your foot hits something hard in the void...",
  "explore.treasure.2": () => "It's a hidden treasure chest!",
  "explore.treasure.found": ({ gold, total }) => `You found ${gold} gold! Total: ${total}`,
  "explore.nothing.1": () => "You walk into the terminal void...",
  "explore.nothing.2": () => "The air smells like burnt circuits.",
  "explore.nothing.3": () => "Nothing happens. For now.",

  "battle.initiative": ({ hero, heroRoll, enemy, enemyRoll }) =>
    `🎲 Initiative: ${hero} ${heroRoll} vs ${enemy} ${enemyRoll}`,
  "battle.first": ({ name }) => `${name} acts first.`,
  "battle.hit": ({ attacker, target, damage, roll, dice, diceRoll }) =>
    `🎲 ${roll}${diceText(dice, diceRoll)} · ${attacker} hits ${target} for ${damage} damage.`,
  "battle.crit": ({ attacker, target, damage, roll, dice, diceRoll }) =>
    `🎲 ${roll}${diceText(dice, diceRoll)} · Critical hit! ${attacker} hits ${target} for ${damage} damage.`,
  "battle.miss": ({ attacker, roll }) => `🎲 ${roll} · ${attacker} misses!`,
  "battle.dodge": ({ attacker, target, roll }) => `🎲 ${roll} · ${target} dodges ${attacker}'s attack!`,
  "battle.potion": ({ hero, item, hp, dice, diceRoll }) =>
    `${diceLead(dice, diceRoll)}${hero} used ${item} and recovered ${hp} HP.`,
  "battle.noPotions": () => "You have no potions!",
  "battle.fleeFailed": ({ roll }) => `🎲 ${roll} · You failed to escape!`,
  "battle.flee.1": ({ roll }) => `🎲 ${roll} · You run as fast as you can...`,
  "battle.flee.2": () => "You escaped!",
  "battle.victory": ({ enemy }) => `${enemy} has been defeated!`,
  "battle.rewards": ({ xp, gold }) => `You gain ${xp} XP and ${gold} gold.`,
  "battle.levelUp": ({ level }) => `Level up! You are now level ${level}!`,
  "battle.defeat.1": ({ enemy }) => `${enemy} was too strong...`,
  "battle.defeat.2": () => "You wake up at the edge of the void, fully healed.",

  "log.started": ({ hero, enemy, level }) => `Battle started: ${hero} vs ${enemy} (level ${level})`,
  "log.fleeFailed": ({ hero, enemy }) => `${hero} failed to flee from ${enemy}`,
  "log.fled": ({ hero, enemy }) => `${hero} fled from ${enemy}`,
  "log.victory": ({ hero, enemy, xp, gold }) => `${hero} defeated ${enemy} (+${xp} XP, +${gold} gold)`,
  "log.defeat": ({ hero, enemy }) => `${hero} was defeated by ${enemy}`,

  "camp.made": () => "You set up camp. The fire crackles in the void.",
  "camp.broken": ({ turns }) => `You pack up your camp after ${turns} rest${turns === 1 ? "" : "s"} and move on.`,
  "rest.start": ({ turn }) => `Rest #${turn}: you close your eyes...`,
  "rest.watch": ({ roll, ambushMax }) => `🎲 Watch roll: ${roll} (ambush on 1–${ambushMax})`,
  "rest.ambush.1": () => "Something creeps into your camp while you sleep!",
  "rest.ambush.appears": ({ enemy }) => `A ${enemy} attacks!`,
  "rest.heal": ({ hp, dice, diceRoll }) => `${diceLead(dice, diceRoll)}You wake up rested and recover ${hp} HP.`,
  "rest.perfect": ({ hp }) => `A perfect night's sleep. You recover ${hp} HP and feel brand new!`,
  "rest.notNeeded": () => "You're not tired. Your HP is already full.",

  "inventory.hpFull": () => "Your HP is already full.",
  "inventory.used": ({ item, hp, dice, diceRoll }) =>
    `${diceLead(dice, diceRoll)}You used ${item} and recovered ${hp} HP.`,
  "shop.bought": ({ item, price }) => `You bought ${item} for ${price} gold.`,
};
