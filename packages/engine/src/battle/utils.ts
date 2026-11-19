import { addDefeated, damageOf, gainXp, heal, takeDamage } from "../character";
import { VICTORY_HEAL } from "../data";
import { appendLog } from "../log";
import { msg, story } from "../messages";
import { maxHp } from "../stats";
import type { StepResult } from "../step/types";
import type { Character, Enemy, GameState, Message } from "../types";
import type { Fighter, Turn } from "./types";

export function hit<T extends Fighter>(attacker: Fighter, target: T): { target: T; line: string } {
  const damage = damageOf(attacker);
  return { target: takeDamage(target, damage), line: `${attacker.name} hits ${target.name} for ${damage} damage.` };
}

/** Enemy hits back if still alive, then resolves victory / defeat. */
export function finishTurn(state: GameState, turn: Turn, enemyAttacks: boolean): StepResult {
  let { character, enemy } = turn;
  const lines = [...turn.lines];
  const logLines = [...(turn.logLines ?? turn.lines)];

  if (enemyAttacks && enemy.hp > 0) {
    const r = hit(enemy, character);
    character = r.target;
    lines.push(r.line);
    logLines.push(r.line);
  }

  const messages = lines.map((l) => msg(l, "info"));
  const log = appendLog(state.log, ...logLines);

  if (enemy.hp <= 0) return victory(state, character, enemy, messages, log);
  if (character.hp <= 0) return defeat(state, character, enemy, messages, log);

  return { state: { ...state, character, phase: { kind: "battle", enemy }, log }, messages };
}

/** XP, gold, records the enemy and heals VICTORY_HEAL of max HP. */
export function victory(
  state: GameState,
  c: Character,
  enemy: Enemy,
  messages: Message[],
  log: string[],
): StepResult {
  const oldLevel = c.level;
  let character = gainXp(c, enemy.xpReward);
  character = addDefeated({ ...character, gold: character.gold + enemy.goldReward }, enemy.name);
  const beforeHeal = character.hp;
  character = heal(character, Math.trunc(maxHp(character.stats, character.level) * VICTORY_HEAL));

  const lines = [
    `${enemy.name} has been defeated!`,
    `You gain ${enemy.xpReward} XP and ${enemy.goldReward} gold.`,
    `You catch your breath and recover ${character.hp - beforeHeal} HP.`,
  ];
  if (character.level > oldLevel) lines.push(`Level up! You are now level ${character.level}!`);

  return {
    state: {
      ...state,
      character,
      phase: { kind: "explore" },
      log: appendLog(log, `${c.name} defeated ${enemy.name} (+${enemy.xpReward} XP, +${enemy.goldReward} gold)`),
    },
    messages: [...messages, ...story(lines, "good")],
  };
}

/** Full heal and back to exploring. */
export function defeat(
  state: GameState,
  c: Character,
  enemy: Enemy,
  messages: Message[],
  log: string[],
): StepResult {
  const character = { ...c, hp: maxHp(c.stats, c.level) };
  return {
    state: {
      ...state,
      character,
      phase: { kind: "explore" },
      log: appendLog(log, `${c.name} was defeated by ${enemy.name}`),
    },
    messages: [
      ...messages,
      ...story([`${enemy.name} was too strong...`, "You wake up at the edge of the void, fully healed."], "bad"),
    ],
  };
}
