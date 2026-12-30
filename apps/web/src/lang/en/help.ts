import type { HelpTexts } from "@/lang/types";

/** "How to play", for someone who has never played a role-playing game. Numbers come from the game's rules. */
export const help: HelpTexts = {
  intro: "Pick a topic.",
  topics: {
    dice: {
      title: "Dice",
      lines: () => [
        "The game rolls the dice for you. A die is named by its sides: a d20 gives 1 to 20, a d4 gives 1 to 4.",
        "1d4+1: roll one d4 and add 1. A 1 makes 2 and a 4 makes 5, so you get 2 to 5.",
        "2d6: roll two d6 and add them: 2 to 12.",
        "Weapons show their range, like 1d8 (1–8). When you hit, your hero adds their own bonus on top.",
      ],
    },
    attack: {
      title: "Hitting and armor",
      lines: ({ fumble, crit }) => [
        "To attack, the game rolls a d20 and adds your attack bonus.",
        "If the total reaches the enemy's armor, you hit. Example: a 9 with +5 makes 14, enough against Armor 13.",
        `A ${fumble === 1 ? "1" : `${fumble} or less`} on the die always misses. A ${crit}${crit < 20 ? " or more" : ""} is a critical hit: it always hits and rolls the damage dice twice. Some weapons and skills get it with less.`,
        "Enemies attack you the same way. More armor means they hit you less.",
      ],
    },
    hp: {
      title: "HP and falling",
      lines: ({ goldLost, flee }) => [
        "HP (hit points) is your life. Damage takes it away. Potions, resting and some skills or spells give it back.",
        `At 0 HP you fall. You wake up fully healed at your last camp (or where you started)${goldLost ? `, with ${goldLost}% less gold` : ""}.`,
        "You keep your level, your XP and your things.",
        `If a fight is too hard, flee. It takes your action and works with ${flee} or more on a d20.`,
      ],
    },
    turn: {
      title: "Your turn",
      lines: () => [
        "Fights go in turns. First everyone rolls initiative, which says who goes first.",
        "Each turn you have one action and one bonus action.",
        "Action: attack, cast a spell or flee.",
        "Bonus action: drink a potion, or use certain skills. A few skills cost nothing.",
        "Reaction: a defense some heroes have. It works by itself when an enemy attacks.",
        "When nothing is left, the turn passes by itself. You can also choose End turn.",
      ],
    },
    advantage: {
      title: "Advantage",
      lines: ({ advantageDice, advantageBonus }) => [
        ...(advantageBonus > 0
          ? [`Advantage: add ${advantageBonus} to the d20.`, `Disadvantage: take ${advantageBonus} away from the d20.`]
          : advantageDice === 2
            ? ["Advantage: roll two d20 and keep the higher one. With 6 and 15, you use 15.", "Disadvantage: roll two d20 and keep the lower one. With 6 and 15, you use 6."]
            : [`Advantage: roll ${advantageDice} d20 and keep the highest one.`, `Disadvantage: roll ${advantageDice} d20 and keep the lowest one.`]),
        "Some skills give advantage, and so does attacking a sleeping enemy.",
        "Whoever is taken by surprise rolls initiative with disadvantage: you in an ambush you don't spot, or enemies you attack first.",
      ],
    },
    magic: {
      title: "Magic and MP",
      lines: ({ sureSpells, reactionSpells }) => [
        "Spells spend MP (magic points). The price is next to each spell. Spells that cost nothing can always be used.",
        "Casting a spell takes your action.",
        `Some spells roll to attack, like a weapon. With others the enemy rolls to resist: then it takes half the damage, or no effect.${sureSpells ? " Some never miss." : ""}`,
        ...(reactionSpells ? ["Some work by themselves on the enemies' turn and spend MP. In a fight you can turn reactions off to save it."] : []),
        "Resting in camp gives MP back.",
      ],
    },
    camp: {
      title: "Camp and rest",
      lines: ({ firstRisk, maxRisk, perfect }) => [
        "Choose Make camp, then Rest, to get HP back (and MP, if you have magic).",
        `Enemies may ambush you while you sleep: ${firstRisk}% on the first rest, more each time, up to ${maxRisk}%.`,
        "An ambush is a fight: you get no healing and the camp is lost.",
        `With a ${perfect} on the d20 you sleep perfectly and recover everything.`,
        "Where you last camped is where you wake up if you fall.",
        "You can also save your game in camp.",
      ],
    },
    levels: {
      title: "Levels and XP",
      lines: ({ maxLevel }) => [
        "Each enemy you beat gives XP (experience) and gold as soon as it falls. The XP is yours even if you then flee or fall.",
        "With enough XP you go up a level: more HP (and MP, with magic) and, at some levels, better numbers and new skills or spells.",
        "A new level adds the extra HP, but does not heal you fully.",
        `Character shows how much XP you need next. The highest level is ${maxLevel}.`,
      ],
    },
  },
};
