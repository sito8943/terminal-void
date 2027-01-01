import { lead, mark, plus, rolled } from "@/lang/format";
import { dice } from "./dice";
import type { GenericMessageTexts, MessageExtra } from "@/lang/types";

/** The game's own line for a hit of this attack, if it has one. */
const hitLine = (p: { attacker: string; target: string; damage: number }, attack: MessageExtra["attack"]): string | undefined => attack?.used?.({ enemy: p.attacker, target: p.target, damage: p.damage });

/** " with its Bite", when the enemy's attack has a name. */
const using = (weapon?: string): string => (weapon ? ` with its ${weapon}` : "");

/** A condition's name inside a line: "is poisoned". */
const lower = (name: string): string => name.toLowerCase();

/** What the built-in conditions do to someone, in a line: gained, resisted, ended, still on. A game's own say it in its texts. */
const GAIN: Readonly<Record<string, string>> = { prone: "is knocked prone", paralyzed: "is paralyzed", asleep: "falls asleep" };
const RESIST: Readonly<Record<string, string>> = { prone: "keeps their footing", paralyzed: "fights off the paralysis", asleep: "resists the sleep" };
const END: Readonly<Record<string, string>> = { prone: "gets back up", paralyzed: "can move again", asleep: "wakes up" };
const STAYS: Readonly<Record<string, string>> = { prone: "is still down", paralyzed: "is still paralyzed and loses the turn", asleep: "is fast asleep" };

export const messages: GenericMessageTexts = {
  "game.welcome": ({ hero, class: cls }) => `Welcome, ${hero} the ${cls}...`,
  "game.carry": ({ weapon, potions }) => `You carry a ${weapon} and ${potions} potions. Use them wisely.`,
  "game.begins": () => "Your adventure begins now.",

  "error.noCharacter": () => "No character yet. Start a new game first.",
  "error.inBattle": () => "You can't do that in the middle of a battle!",
  "error.notInBattle": () => "There is nothing to fight here.",
  "error.unknownClass": ({ class: cls }) => `Unknown class: ${cls}`,
  "error.unknownRace": ({ race }) => `Unknown race: ${race}`,
  "error.pickSubrace": ({ race }) => `Pick which ${race}.`,
  "error.cantAttack": (p, _, { condition }) => `You can't attack while ${lower(condition?.name ?? p.condition)}.`,
  "error.cantFlee": (p, _, { condition }) => `You can't flee while ${lower(condition?.name ?? p.condition)}.`,
  "error.notPlayable": ({ race }) => `Heroes can't be ${race}.`,
  "error.unknownGender": ({ gender }) => `Unknown gender: ${gender}`,
  "error.nameEmpty": () => "Characters can't have an empty name. Come on, don't be shy!",
  "error.nameShort": ({ min }) => `Too short! Your name needs at least ${min} letters.`,
  "error.nameLetters": () => "Names can only contain letters and spaces. No funny symbols, please!",
  "error.noSuchItem": () => "There is no such item in your bag.",
  "error.noCampHere": () => "You can't make camp here.",
  "error.inCamp": () => "You're camping. Break camp first.",
  "error.inEncounter": () => "Decide first what to do with them.",
  "error.noSneak": () => "There is no sneaking past them here.",
  "error.notCamping": () => "You need to set up camp first.",
  "error.noSuchWeapon": () => "You don't have that weapon in your bag.",
  "error.sellEquipped": () => "You can't sell the weapon you have equipped.",
  "error.notSellable": () => "The shop doesn't want that weapon.",
  "error.notForSale": () => "The shop doesn't sell that to you.",
  "error.noShopHere": () => "There is no shop here.",
  "error.notEnoughGold": ({ price }) => `Not enough gold. You need ${price} gold.`,
  "error.noExit": () => "You can't walk there from here.",
  "error.noFeature": () => "There is nothing to try here.",
  "error.noNpc": () => "There is nobody like that here.",
  "error.noOffer": () => "There is no offer to answer.",
  "error.noSparHere": () => "There is nobody to spar with here.",
  "error.tooHurt": ({ hp }) => `You're too hurt to try: a failure can cost ${hp} HP.`,
  "error.noTarget": () => "There's no such enemy to attack.",
  "error.reaction": () => "That works by itself, on the enemies' turns.",
  "error.noAction": () => "You already used your action this turn.",
  "error.noBonus": () => "You already used your bonus action this turn.",
  "error.alreadyHas": ({ enemy }, _, { condition }) => `${enemy} is already ${lower(condition?.name ?? "")}.`,
  "error.cantRun": ({ enemy }) => `${enemy} can't run away now.`,
  "error.conditionImmune": ({ enemy }) => `${enemy} is immune to that.`,
  "error.unknownSkill": () => "You don't know that skill.",
  "error.skillSpent": ({ skill }) => `${skill} is spent for this battle.`,
  "error.alreadyHidden": () => "You're already hidden.",
  "error.alreadyMarked": () => "Your mark is on another enemy that still stands.",
  "error.nothingToAim": () => "You have no attack left to aim this turn.",
  "error.noAttackLeft": () => "You have no attack left this turn.",
  "error.noHit": () => "Hit an enemy first: this goes right after a hit.",
  "error.inForm": ({ form }) => `You can't cast spells as ${form}.`,
  "error.notHurtEnough": ({ hp }) => `This only heals up to ${hp} HP.`,
  "error.alreadyInspired": () => "You already keep a die.",
  "error.alreadyQuick": () => "Your next spell is already quick.",
  "error.skillPassive": ({ skill }) => `${skill} works by itself when you need it.`,
  "error.unknownSpell": () => "You don't know that spell.",
  "error.notEnoughMana": ({ cost }) => `Not enough MP: you need ${cost}.`,
  "error.notEnoughHp": ({ cost }) => `Not enough HP: it costs ${cost}, and you need more than that.`,

  "move.area": ({ area }) => `=== ${area} ===`,
  "move.scenario": ({ scenario }) => `--- ${scenario} ---`,
  "move.room": ({ room }) => `You arrive at ${room}.`,

  "explore.roll": (p, show) => (show.explore ? mark(dice.explore(p)) : ""),
  "explore.surprise.appears": ({ enemy }) => `A ${enemy} ambushes you!`,
  "explore.surprise.group": ({ enemies }) => `${enemies} ambush you!`,
  "explore.battle.appears": ({ enemy }) => `You spot a ${enemy}.`,
  "explore.battle.group": ({ enemies }) => `You spot enemies: ${enemies}.`,
  "explore.treasure.found": ({ gold, total, dice: d, diceRoll }, show) =>
    `${lead(show.treasure && rolled(d, diceRoll))}You found ${gold} gold! Total: ${total}`,

  "check.sneak.success": (p, show) => `${lead(show.check && dice.check(p))}You slip past without a sound.`,
  "check.sneak.fail": (p, show) => `${lead(show.check && dice.check(p))}A step too loud: they hear you!`,
  "check.spot.success": (p, show) => `${lead(show.check && dice.check(p))}You notice it just in time: they don't surprise you.`,
  "check.spot.fail": (p, show) => `${lead(show.check && dice.check(p))}You see it too late!`,

  "npc.talk": ({ npc, roll }, _show, { npc: words }) => (words?.lines?.length ? `${npc}: “${words.lines[roll % words.lines.length]}”` : `${npc} has nothing to say.`),
  "quest.offer": ({ npc, quest }, _show, { quest: words }) => (words?.offer?.length ? words.offer.map((line) => `${npc}: “${line}”`).join("\n") : `${npc} has a quest for you: ${quest}.`),
  "quest.start": ({ quest }) => `New quest: ${quest}.`,
  "quest.declined": ({ quest }) => `Not now: ${quest} can wait.`,
  "quest.objective": ({ quest }, _show, { quest: words }) => `Objective complete: ${words?.objective ?? quest}.`,
  "quest.next": ({ quest }, _show, { quest: words }) => (words?.next?.length === 1 ? `Next objective: ${words.next[0]}.` : `Still to do: ${words?.next?.join(", ") || quest}.`),
  "quest.ready": ({ quest, npc, room }) => `Next: go back to ${npc} in ${room} to hand in ${quest}.`,
  "quest.done": ({ quest }, _show, { quest: words }) => {
    const said = words?.done && (words.giver === undefined ? words.done : `${words.giver}: “${words.done}”`);
    return [said, `Quest completed: ${quest}.`].filter(Boolean).join("\n");
  },
  "quest.reminder": ({ npc, quest }, _show, { quest: words }) => (words?.reminder ? `${npc}: “${words.reminder}”` : `${npc} is still waiting: ${quest}.`),
  "quest.talk": ({ npc, quest }, _show, { quest: words }) => (words?.talk ? `${npc}: “${words.talk}”` : `You talk to ${npc} about ${quest}.`),
  "npc.after": ({ npc, roll }, _show, { npc: words }) => {
    const lines = words?.after?.length ? words.after : words?.lines;
    return lines?.length ? `${npc}: “${lines[roll % lines.length]}”` : `${npc} has nothing to say.`;
  },

  "spar.start": ({ enemy }) => `Practice fight against ${enemy}. You go in rested and ready.`,
  "spar.won": ({ enemy, xp }) => `${enemy} yields: you win the bout${xp > 0 ? ` and learn from it (+${xp} XP)` : ""}.`,
  "spar.lost": ({ enemy }) => `${enemy} wins the bout. You catch your breath, rested again, and keep everything you had.`,

  "boss.raises": (p, _show, { skill }) => skill?.used?.(p) ?? "",

  "feature.success": (p, show, { feature }) => `${lead(show.check && dice.check(p))}${feature?.success ?? ""}`,
  "feature.fail": (p, show, { feature }) => `${lead(show.check && dice.check(p))}${feature?.fail(0) ?? ""}`,
  "feature.hurt": (p, show, { feature }) =>
    `${lead(show.check && dice.check(p), show.damage && rolled(p.dice, p.diceRoll))}${feature?.fail(p.damage) ?? ""}`,
  "feature.gold": ({ gold, total, dice: d, diceRoll }, show, { feature }) =>
    `${lead(show.treasure && rolled(d, diceRoll))}${feature?.loot?.gold(gold, total) ?? ""}`,
  "feature.item": ({ item }, _show, { feature }) => feature?.loot?.item(item) ?? "",
  "feature.mana": ({ mp, dice: d, diceRoll }, show, { feature }) =>
    `${lead(show.healing && rolled(d, diceRoll))}${feature?.mana?.gained(mp) ?? ""}`,
  "feature.xp": ({ xp }, _show, { feature }) => feature?.xp?.gained(xp) ?? "",
  "feature.manaFull": (_p, _show, { feature }) => feature?.mana?.full ?? "",

  "battle.initiative": (p, show) => (show.initiative ? mark(dice.initiative(p)) : ""),
  "battle.order": ({ names }) => `Turn order: ${names}.`,
  "battle.turn": ({ hero }) => `Your turn, ${hero}.`,
  "battle.hit": (p, show, { attack }) => `${lead(show.attack && dice.attack(p), show.damage && rolled(p.dice, p.diceRoll) + plus(p.plus))}${hitLine(p, attack) ?? `${p.attacker} hits ${p.target}${using(p.weapon)} for ${p.damage} damage.`}`,
  "battle.crit": (p, show, { attack }) => `${lead(show.attack && dice.attack(p), show.damage && rolled(p.dice, p.diceRoll) + plus(p.plus))}Critical hit! ${hitLine(p, attack) ?? `${p.attacker} hits ${p.target}${using(p.weapon)} for ${p.damage} damage.`}`,
  "battle.miss": (p, show) => `${lead(show.attack && dice.attack(p))}${p.attacker} misses ${p.target}${using(p.weapon)}.`,
  "battle.potion": ({ hero, item, hp, dice: d, diceRoll }, show) =>
    `${lead(show.healing && rolled(d, diceRoll))}${hero} used ${item} and recovered ${hp} HP.`,
  "battle.potion.mp": ({ hero, item, mp, mpDice, mpRoll }, show) =>
    `${lead(show.healing && rolled(mpDice, mpRoll))}${hero} used ${item} and recovered ${mp} MP.`,
  "battle.potion.both": (p, show) =>
    `${lead(show.healing && rolled(p.dice, p.diceRoll), show.healing && rolled(p.mpDice, p.mpRoll))}${p.hero} used ${p.item} and recovered ${p.hp} HP and ${p.mp} MP.`,
  "battle.throw": (p, show) => `${lead(show.damage && rolled(p.dice, p.diceRoll))}${p.hero} throws ${p.item} at ${p.target}: ${p.damage} damage.`,
  "battle.noPotions": () => "You have no potions!",
  "battle.spell.hit": (p, show) => `${lead(show.damage && rolled(p.dice, p.diceRoll))}${p.attacker} casts ${p.spell} on ${p.target}: ${p.damage} damage.`,
  "battle.spell.strike": (p, show) => `${lead(show.attack && dice.attack(p), show.damage && rolled(p.dice, p.diceRoll))}${p.attacker}'s ${p.spell} hits ${p.target}: ${p.damage} damage.`,
  "battle.spell.miss": (p, show) => `${lead(show.attack && dice.attack(p))}${p.attacker}'s ${p.spell} misses ${p.target}.`,
  "battle.spell.cast": ({ hero, spell }) => `${hero} casts ${spell}!`,
  "battle.spell.burst": (p, show) => `${lead(show.attack && dice.save(p), show.damage && rolled(p.dice, p.diceRoll))}${p.target} takes ${p.damage} damage.`,
  "battle.spell.half": (p, show) => `${lead(show.attack && dice.save(p), show.damage && rolled(p.dice, p.diceRoll))}${p.target} resists and takes half: ${p.damage} damage.`,
  "battle.spell.heal": ({ hero, spell, hp, dice: d, diceRoll }, show) =>
    `${lead(show.healing && rolled(d, diceRoll))}${hero} casts ${spell} and recovers ${hp} HP.`,
  "battle.spell.drain": ({ hero, hp }) => `${hero} drains life: +${hp} HP.`,
  "battle.spell.answer": ({ hero, spell, cost }) => `Reaction! ${hero} answers with ${spell} (${cost} MP).`,
  "battle.spell.shield": ({ hero, spell, ac, cost }) => `Reaction! ${hero} raises ${spell}: +${ac} armor until the next turn (${cost} MP).`,
  "battle.spell.stopped": ({ attacker, target, spell, shield }) => `${attacker} casts ${spell}: ${target}'s ${shield} stops it.`,
  "battle.spell.saved": (p, show) => `${lead(show.attack && dice.save(p))}${p.target} avoids it: no damage.`,
  "battle.spell.mark": ({ hero, target, spell }) => `${hero} casts ${spell} on ${target}!`,
  "battle.spell.lingers": ({ spell }) => `${spell} is still there!`,
  "battle.concentration.stays": (p, show) => `${lead(show.attack && dice.save(p))}${p.hero} keeps ${p.spell} up.`,
  "battle.runAway": ({ target, from, roll, bonus, dc }, show) =>
    `${lead(show.attack && roll !== undefined && bonus !== undefined && dc !== undefined && dice.save({ roll, bonus, dc }))}${target} runs from ${from} for a moment!`,
  "battle.runAway.saved": (p, show) => `${lead(show.attack && dice.save(p))}${p.target} doesn't run.`,
  "battle.runAway.strike": ({ attacker, target }) => `Reaction! ${attacker} strikes at ${target} on the way out.`,
  "battle.concentration.end": ({ hero, spell, roll, bonus, dc }, show) =>
    `${lead(show.attack && roll !== undefined && bonus !== undefined && dc !== undefined && dice.save({ roll, bonus, dc }))}${hero}'s ${spell} ends.`,
  "battle.spell.condition": (p, show, { condition }) =>
    `${lead(show.attack && dice.save(p))}${p.condition === "asleep" && !condition?.gain ? `${p.hero} lulls ${p.target} to sleep.` : `${p.hero}'s spell takes hold. ${condition?.gain?.(p) ?? `${p.target} ${GAIN[p.condition] ?? `is ${lower(condition?.name ?? p.condition)}`}!`}`}`,
  "battle.spell.resist": (p, show, { condition }) => `${lead(show.attack && dice.save(p))}${condition?.resist?.(p) ?? `${p.target} ${RESIST[p.condition] ?? `resists being ${lower(condition?.name ?? p.condition)}`}!`}`,
  "battle.condition.gain": (p, show, { condition }) =>
    `${lead(show.attack && dice.save(p))}${condition?.gain?.(p) ?? `${p.target} ${GAIN[p.condition] ?? `is ${lower(condition?.name ?? p.condition)}`}!`}`,
  "battle.condition.start": (p, _, { condition }) => condition?.gain?.(p) ?? `${p.target} ${GAIN[p.condition] ?? `is ${lower(condition?.name ?? p.condition)}`}!`,
  "battle.condition.resist": (p, show, { condition }) =>
    `${lead(show.attack && dice.save(p))}${condition?.resist?.(p) ?? `${p.target} ${RESIST[p.condition] ?? `resists being ${lower(condition?.name ?? p.condition)}`}.`}`,
  "battle.condition.end": (p, show, { condition }) =>
    `${lead(show.attack && typeof p.roll === "number" && typeof p.bonus === "number" && typeof p.dc === "number" && dice.save({ roll: p.roll, bonus: p.bonus, dc: p.dc }))}${condition?.end?.(p) ?? `${p.target} ${END[p.condition] ?? `is no longer ${lower(condition?.name ?? p.condition)}`}.`}`,
  "battle.condition.stays": (p, show, { condition }) =>
    `${lead(show.attack && dice.save(p))}${condition?.stays?.(p) ?? `${p.target} ${STAYS[p.condition] ?? `is still ${lower(condition?.name ?? p.condition)}`}.`}`,
  "battle.condition.hurts": (p, show, { condition }) =>
    `${lead(show.damage && rolled(p.dice, p.diceRoll))}${condition?.hurts?.(p) ?? `${p.target} takes ${p.damage} damage from being ${lower(condition?.name ?? p.condition)}.`}`,
  "battle.regenerates": ({ enemy, hp }) => `${enemy} regenerates ${hp} HP.`,
  "battle.regeneratesMp": ({ enemy, mp }) => `${enemy} recovers ${mp} MP.`,
  "battle.burned": ({ enemy }) => `${enemy}'s wounds don't close this turn.`,
  "battle.weak": ({ enemy, damageType, damage }) => `${enemy} is weak to ${damageType.toLowerCase()}: ${damage} damage!`,
  "battle.resists": ({ enemy, damageType, damage }) => `${enemy} resists ${damageType.toLowerCase()}: only ${damage} damage.`,
  "battle.immune": ({ enemy, damageType }) => `${enemy} is immune to ${damageType.toLowerCase()}.`,
  "battle.absorbs": ({ enemy, damageType, damage }) => `${enemy} absorbs the ${damageType.toLowerCase()} and heals ${damage} HP!`,
  "battle.spell.learned": ({ spell }) => `You learned a new spell: ${spell}!`,
  "battle.paysHp": ({ hero, hp }) => `${hero} pays ${hp} HP.`,
  "battle.skill.heal": ({ hero, skill, hp, dice: d, diceRoll }, show) =>
    `${lead(show.healing && rolled(d, diceRoll))}${hero} uses ${skill} and recovers ${hp} HP.`,
  "battle.skill.surge": ({ hero }) => `${hero} surges with energy: one more action this turn!`,
  "battle.skill.attacks": ({ hero, skill, count }) => `${hero} uses ${skill}: ${count === 1 ? "one more attack" : `${count} more attacks`} this turn!`,
  "battle.skill.hide": (p, show) => `${lead(show.check && dice.check(p))}${p.hero} melts into the shadows.`,
  "battle.foundEnemy": (p, show) => `${lead(show.check && dice.check(p))}You find ${p.enemy}: it is no longer hidden.`,
  "battle.found": (p, show) => `${lead(show.check && dice.check(p))}${p.hero} finds you: you are no longer hidden.`,
  "battle.skill.hideFail": (p, show) => `${lead(show.check && dice.check(p))}${p.hero} finds nowhere to hide.`,
  "battle.skill.aim": ({ hero }) => `${hero} takes a breath and aims.`,
  "battle.skill.inspire": ({ hero, skill, dice: d }) => `${skill}: ${hero} keeps a ${d} for the next roll that fails.`,
  "battle.skill.inspired": ({ skill, more }) => `${skill}: +${more} to the roll!`,
  "battle.skill.shape": ({ hero, form }) => `${hero} turns into ${form}!`,
  "battle.skill.unshape": ({ hero }) => `${hero} is themselves again.`,
  "battle.skill.quicken": ({ hero, skill }) => `${skill}: ${hero}'s next spell takes only the bonus action.`,
  "battle.skill.tempHp": ({ hero, skill, hp }) => `${skill}: ${hero} has ${hp} temporary HP.`,
  "battle.skill.deflect": ({ hero, skill, attacker, less }) => `Reaction! ${hero} uses ${skill}: ${less} less damage from ${attacker}.`,
  "battle.skill.sendBack": ({ hero, target, left, spent }) => `${hero} sends it back at ${target}!${left === undefined ? "" : ` (${spent}: ${left} left)`}`,
  "battle.skill.harm": ({ hero, skill, target }) => `${hero} uses ${skill} on ${target}!`,
  "battle.skill.mark": ({ hero, target }) => `${hero} marks ${target} as prey.`,
  "battle.skill.dodge": ({ hero, attacker, share }) =>
    `Reaction! ${hero} rolls with ${attacker}'s blow: ${share === 0.5 ? "half" : `only ${Math.round(share * 100)}% of the`} damage.`,
  "battle.skill.cut": ({ hero, skill, attacker, less, left }) => `Reaction! ${hero} uses ${skill}: -${less} to ${attacker}'s attack roll${left === undefined ? "" : ` (${left} left)`}.`,
  "battle.reactions.on": () => "You will use your reactions.",
  "battle.reactions.off": () => "You will save your reactions.",
  "battle.skill.second": ({ skill, hero, target }) => `${skill}: ${hero} strikes at ${target} too.`,
  "battle.skill.extra": ({ skill, target, damage, dice: d, diceRoll }, show) =>
    `${lead(show.damage && rolled(d, diceRoll))}${skill}: ${damage} extra damage to ${target}.`,
  "battle.skill.graze": ({ skill, target, damage }) => `${skill}: the miss still does ${damage} damage to ${target}.`,
  "battle.skill.feed": ({ hero, skill, hp }) => `${skill}: ${hero} recovers ${hp} HP.`,
  "battle.extra": ({ target, damage, damageType, dice: d, diceRoll }, show) =>
    `${lead(show.damage && rolled(d, diceRoll))}And ${damage} ${damageType.toLowerCase()} damage to ${target}.`,
  "battle.skill.learned": ({ skill }) => `You learned a new skill: ${skill}!`,
  "battle.fleeFailed": (p, show) => `${lead(show.flee && dice.flee(p))}You failed to escape!`,
  "battle.flee.1": (p, show) => `${lead(show.flee && dice.flee(p))}You run as fast as you can...`,
  "battle.flee.2": () => "You escaped!",
  "battle.victory": ({ enemy }) => `${enemy} has been defeated!`,
  "battle.rewards": ({ xp, gold }) => `You gain ${xp} XP and ${gold} gold.`,
  "battle.drop": ({ enemy, item }) => `${enemy} leaves something behind: ${item}. It's in your bag.`,
  "battle.levelUp": ({ level, hp, mp }) => `Level up! You are now level ${level}: +${hp} max HP${mp > 0 ? `, +${mp} max MP` : ""}.`,
  "battle.defeat.1": ({ enemy }) => `${enemy} was too strong...`,
  "battle.defeat.group": () => "There were too many of them...",
  "battle.defeat.2": ({ room }) => `You wake up at ${room}, fully healed.`,
  "battle.goldLost": ({ gold, total }) => `Your purse feels lighter: you lost ${gold} gold. Total: ${total}`,

  "log.started": ({ hero, enemy }) => `Battle started: ${hero} vs ${enemy}`,
  "log.fleeFailed": ({ hero, enemy }) => `${hero} failed to flee from ${enemy}`,
  "log.fled": ({ hero, enemy }) => `${hero} fled from ${enemy}`,
  "log.victory": ({ hero, enemy, xp, gold }) => `${hero} defeated ${enemy} (+${xp} XP, +${gold} gold)`,
  "log.sparWon": ({ hero, enemy, xp }) => `${hero} won a sparring bout against ${enemy} (+${xp} XP)`,
  "log.sparLost": ({ hero, enemy }) => `${hero} lost a sparring bout against ${enemy}`,
  "log.defeat": ({ hero, enemy, gold }) => `${hero} was defeated by ${enemy}${gold ? ` (-${gold} gold)` : ""}`,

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

  "inventory.onlyInBattle": () => "That is thrown in battle, not used here.",
  "inventory.hpFull": () => "Your HP is already full.",
  "inventory.mpFull": () => "Your MP is already full.",
  "inventory.hpMpFull": () => "Your HP and MP are already full.",
  "inventory.used": ({ item, hp, dice: d, diceRoll }, show) =>
    `${lead(show.healing && rolled(d, diceRoll))}You used ${item} and recovered ${hp} HP.`,
  "inventory.used.mp": ({ item, mp, mpDice, mpRoll }, show) => `${lead(show.healing && rolled(mpDice, mpRoll))}You used ${item} and recovered ${mp} MP.`,
  "inventory.used.both": (p, show) =>
    `${lead(show.healing && rolled(p.dice, p.diceRoll), show.healing && rolled(p.mpDice, p.mpRoll))}You used ${p.item} and recovered ${p.hp} HP and ${p.mp} MP.`,
  "inventory.equipped": ({ weapon, old }) => `You equip ${weapon}. ${old} goes to your bag.`,
  "shop.sold": ({ item, price }) => `You sold ${item} for ${price} gold.`,
  "shop.bought": ({ item, price }) => `You bought ${item} for ${price} gold.`,
};
