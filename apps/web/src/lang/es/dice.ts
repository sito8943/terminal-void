import { known, range } from "../format";
import type { DiceTexts } from "../types";

export const dice: DiceTexts = {
  explore: ({ roll, surpriseMax: s, battleMax: b, nothingMax: n }) =>
    known(roll, s, b, n)
      ? `🎲 Tirada de exploración: ${roll} (${range(1, s)} emboscada · ${range(s + 1, b)} combate · ${range(b + 1, n)} nada · ${range(n + 1, 20)} tesoro)`
      : known(roll) ? `🎲 Tirada de exploración: ${roll}` : "",
  initiative: ({ hero, heroRoll, enemy, enemyRoll }) =>
    `🎲 Iniciativa: ${hero} ${heroRoll} contra ${enemy} ${enemyRoll} (en empate gana ${hero})`,
  attack: ({ roll, fumble, crit }) =>
    known(roll, fumble, crit) ? `🎲 ${roll} (falla con ${fumble}, crítico con ${range(crit, 20)})` : known(roll) ? `🎲 ${roll}` : "",
  dodge: ({ dodgeRoll, defense, dodgeTarget }) =>
    known(dodgeRoll, defense, dodgeTarget)
      ? `esquiva 🎲 ${dodgeRoll} + DEF ${defense} = ${dodgeRoll + defense} (necesita ${dodgeTarget})`
      : "",
  watch: ({ roll, ambushMax, perfect }) =>
    known(roll, ambushMax, perfect)
      ? `🎲 Tirada de guardia: ${roll} (emboscada con ${range(1, ambushMax)}, noche perfecta con ${perfect})`
      : known(roll) ? `🎲 Tirada de guardia: ${roll}` : "",
  flee: ({ roll, target }) => (known(roll, target) ? `🎲 ${roll} (escapas con ${target}+)` : known(roll) ? `🎲 ${roll}` : ""),
  sleep: ({ roll, needed }) => (known(roll, needed) ? `🎲 ${roll} (se duerme con ${needed}+)` : ""),
  check: ({ roll, bonus, target }) => (known(roll, bonus, target) ? `🎲 ${roll} + ${bonus} = ${roll + bonus} (necesita ${target})` : ""),
  stun: ({ roll, needed }) => (known(roll, needed) ? `🎲 ${roll} (aturde con ${needed}+)` : ""),
};
