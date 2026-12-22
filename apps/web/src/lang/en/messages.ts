import { lead, mark, rolled } from "../format";
import { dice } from "./dice";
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
  "error.noExit": () => "You can't walk there from here.",
  "error.noTarget": () => "There's no such enemy to attack.",
  "error.alreadyShielded": () => "Your shield is already up.",
  "error.alreadyAsleep": () => "That enemy is already asleep.",
  "error.unknownSkill": () => "You don't know that skill.",
  "error.skillSpent": ({ skill }) => `${skill} is spent for this battle.`,
  "error.sneakNotReady": () => "Sneak Attack needs you to act first or be hidden.",
  "error.unknownSpell": () => "You don't know that spell.",
  "error.notEnoughMana": ({ cost }) => `Not enough MP: you need ${cost}.`,

  "move.area": ({ area }) => `=== ${area} ===`,
  "move.scenario": ({ scenario }) => `--- ${scenario} ---`,
  "move.room": ({ room }) => `You arrive at ${room}.`,

  "explore.roll": (p, show) => (show.explore ? mark(dice.explore(p)) : ""),
  "explore.surprise.1": () => "Something leaps at you from the dark!",
  "explore.surprise.appears": ({ enemy }) => `A ${enemy} ambushes you!`,
  "explore.surprise.group": ({ enemies }) => `${enemies} ambush you!`,
  "explore.battle.1": () => "A shadow moves between the lines of code...",
  "explore.battle.2": () => "Something hostile blocks your path.",
  "explore.battle.appears": ({ enemy }) => `A ${enemy} appears! Prepare for battle!`,
  "explore.battle.group": ({ enemies }) => `Enemies appear: ${enemies}! Prepare for battle!`,
  "explore.treasure.1": () => "Your foot hits something hard in the void...",
  "explore.treasure.2": () => "It's a hidden treasure chest!",
  "explore.treasure.found": ({ gold, total, dice: d, diceRoll }, show) =>
    `${lead(show.treasure && rolled(d, diceRoll))}You found ${gold} gold! Total: ${total}`,
  "explore.nothing.1": () => "You walk into the terminal void...",
  "explore.nothing.2": () => "The air smells like burnt circuits.",
  "explore.nothing.3": () => "Nothing happens. For now.",

  "battle.initiative": (p, show) => (show.initiative ? mark(dice.initiative(p)) : ""),
  "battle.first": ({ name }) => `${name} acts first.`,
  "battle.first.group": () => "The enemies act first.",
  "battle.hit": (p, show) =>
    `${lead(show.attack && dice.attack(p), show.dodge && dice.dodge(p), show.damage && rolled(p.dice, p.diceRoll))}${p.attacker} hits ${p.target} for ${p.damage} damage.`,
  "battle.crit": (p, show) =>
    `${lead(show.attack && dice.attack(p), show.damage && rolled(p.dice, p.diceRoll))}Critical hit! ${p.attacker} hits ${p.target} for ${p.damage} damage.`,
  "battle.miss": (p, show) => `${lead(show.attack && dice.attack(p))}${p.attacker} misses!`,
  "battle.dodge": (p, show) =>
    `${lead(show.attack && dice.attack(p), show.dodge && dice.dodge(p))}${p.target} dodges ${p.attacker}'s attack!`,
  "battle.potion": ({ hero, item, hp, dice: d, diceRoll }, show) =>
    `${lead(show.healing && rolled(d, diceRoll))}${hero} used ${item} and recovered ${hp} HP.`,
  "battle.noPotions": () => "You have no potions!",
  "battle.spell.hit": (p, show) => `${lead(show.damage && rolled(p.dice, p.diceRoll))}${p.attacker} casts ${p.spell} on ${p.target}: ${p.damage} damage.`,
  "battle.spell.heal": ({ hero, spell, hp, dice: d, diceRoll }, show) =>
    `${lead(show.healing && rolled(d, diceRoll))}${hero} casts ${spell} and recovers ${hp} HP.`,
  "battle.spell.shield": ({ hero, defense }) => `${hero} raises a magic shield: +${defense} DEF this round.`,
  "battle.spell.sleep": (p, show) => `${lead(show.attack && dice.sleep(p))}${p.hero} lulls ${p.target} to sleep.`,
  "battle.spell.resist": (p, show) => `${lead(show.attack && dice.sleep(p))}${p.target} resists the sleep!`,
  "battle.asleep": ({ enemy }) => `${enemy} is fast asleep.`,
  "battle.wakes": ({ enemy }) => `${enemy} wakes up!`,
  "battle.regenerates": ({ enemy, hp }) => `${enemy} regenerates ${hp} HP.`,
  "battle.spell.learned": ({ spell }) => `You learned a new spell: ${spell}!`,
  "battle.skill.use": ({ hero, skill }) => `${hero} uses ${skill}!`,
  "battle.skill.heal": ({ hero, skill, hp, dice: d, diceRoll }, show) =>
    `${lead(show.healing && rolled(d, diceRoll))}${hero} uses ${skill} and recovers ${hp} HP.`,
  "battle.skill.hide": ({ hero }) => `${hero} melts into the shadows.`,
  "battle.skill.mark": ({ hero, target }) => `${hero} marks ${target} as prey.`,
  "battle.skill.extra": ({ skill, target, damage, dice: d, diceRoll }, show) =>
    `${lead(show.damage && rolled(d, diceRoll))}${skill}: ${damage} extra damage to ${target}.`,
  "battle.fleeFailed": (p, show) => `${lead(show.flee && dice.flee(p))}You failed to escape!`,
  "battle.flee.1": (p, show) => `${lead(show.flee && dice.flee(p))}You run as fast as you can...`,
  "battle.flee.2": () => "You escaped!",
  "battle.victory": ({ enemy }) => `${enemy} has been defeated!`,
  "battle.rewards": ({ xp, gold }) => `You gain ${xp} XP and ${gold} gold.`,
  "battle.levelUp": ({ level }) => `Level up! You are now level ${level}!`,
  "battle.defeat.1": ({ enemy }) => `${enemy} was too strong...`,
  "battle.defeat.group": () => "There were too many of them...",
  "battle.defeat.2": ({ room }) => `You wake up at ${room}, fully healed.`,
  "battle.goldLost": ({ gold, total }) => `Your purse feels lighter: you lost ${gold} gold. Total: ${total}`,

  "log.started": ({ hero, enemy, level }) => `Battle started: ${hero} vs ${enemy} (level ${level})`,
  "log.fleeFailed": ({ hero, enemy }) => `${hero} failed to flee from ${enemy}`,
  "log.fled": ({ hero, enemy }) => `${hero} fled from ${enemy}`,
  "log.victory": ({ hero, enemy, xp, gold }) => `${hero} defeated ${enemy} (+${xp} XP, +${gold} gold)`,
  "log.defeat": ({ hero, enemy, gold }) => `${hero} was defeated by ${enemy}${gold ? ` (-${gold} gold)` : ""}`,

  "camp.made": () => "You set up camp. The fire crackles in the void.",
  "camp.broken": ({ turns }) => `You pack up your camp after ${turns} rest${turns === 1 ? "" : "s"} and move on.`,
  "rest.start": ({ turn }) => `Rest #${turn}: you close your eyes...`,
  "rest.watch": (p, show) => (show.watch ? mark(dice.watch(p)) : ""),
  "rest.ambush.1": () => "Something creeps into your camp while you sleep!",
  "rest.ambush.appears": ({ enemy }) => `A ${enemy} attacks!`,
  "rest.ambush.group": ({ enemies }) => `You are under attack: ${enemies}!`,
  "rest.heal": ({ hp, dice: d, diceRoll }, show) =>
    `${lead(show.healing && rolled(d, diceRoll))}You wake up rested and recover ${hp} HP.`,
  "rest.perfect": ({ hp }) => `A perfect night's sleep. ${hp > 0 ? `You recover ${hp} HP and feel brand new!` : "You feel brand new!"}`,
  "rest.mana": ({ mp, dice: d, diceRoll }, show) => `${lead(show.healing && rolled(d, diceRoll))}Your mind clears: you recover ${mp} MP.`,
  "rest.manaFull": ({ mp }) => `Your magic is fully restored (+${mp} MP).`,
  "rest.notNeeded": () => "You're not tired. Your HP is already full.",

  "inventory.hpFull": () => "Your HP is already full.",
  "inventory.used": ({ item, hp, dice: d, diceRoll }, show) =>
    `${lead(show.healing && rolled(d, diceRoll))}You used ${item} and recovered ${hp} HP.`,
  "shop.bought": ({ item, price }) => `You bought ${item} for ${price} gold.`,
};
