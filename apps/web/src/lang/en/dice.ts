import { known, range } from "../format";
import type { DiceTexts } from "../types";

export const dice: DiceTexts = {
  explore: ({ roll, surpriseMax: s, battleMax: b, nothingMax: n }) =>
    known(roll, s, b, n)
      ? `🎲 Exploration roll: ${roll} (${range(1, s)} ambush · ${range(s + 1, b)} battle · ${range(b + 1, n)} nothing · ${range(n + 1, 20)} treasure)`
      : known(roll) ? `🎲 Exploration roll: ${roll}` : "",
  initiative: ({ hero, heroRoll, enemy, enemyRoll }) =>
    `🎲 Initiative: ${hero} ${heroRoll} vs ${enemy} ${enemyRoll} (ties go to ${hero})`,
  attack: ({ roll, fumble, crit }) =>
    known(roll, fumble, crit) ? `🎲 ${roll} (miss on ${fumble}, crit on ${range(crit, 20)})` : known(roll) ? `🎲 ${roll}` : "",
  dodge: ({ dodgeRoll, defense, dodgeTarget }) =>
    known(dodgeRoll, defense, dodgeTarget)
      ? `dodge 🎲 ${dodgeRoll} + DEF ${defense} = ${dodgeRoll + defense} (needs ${dodgeTarget})`
      : "",
  watch: ({ roll, ambushMax, perfect }) =>
    known(roll, ambushMax, perfect)
      ? `🎲 Watch roll: ${roll} (ambush on ${range(1, ambushMax)}, perfect sleep on ${perfect})`
      : known(roll) ? `🎲 Watch roll: ${roll}` : "",
  flee: ({ roll, target }) => (known(roll, target) ? `🎲 ${roll} (escape on ${target}+)` : known(roll) ? `🎲 ${roll}` : ""),
  sleep: ({ roll, needed }) => (known(roll, needed) ? `🎲 ${roll} (sleeps on ${needed}+)` : ""),
  check: ({ roll, bonus, target }) => (known(roll, bonus, target) ? `🎲 ${roll} + ${bonus} = ${roll + bonus} (needs ${target})` : ""),
  stun: ({ roll, needed }) => (known(roll, needed) ? `🎲 ${roll} (dazed on ${needed}+)` : ""),
};
