import { addDefeated, damageOf, gainXp, heal, takeDamage } from "../character";
import { VICTORY_HEAL } from "../data";
import { appendLog } from "../log";
import { line, msg, nameOf } from "../messages";
import { maxHp } from "../stats";
import type { StepResult } from "../step/types";
import type { Character, Enemy, GameState, Message } from "../types";
import type { Fighter, Turn } from "./types";

export function hit<T extends Fighter>(attacker: Fighter, target: T): { target: T; message: Message } {
  const damage = damageOf(attacker);
  return {
    target: takeDamage(target, damage),
    message: msg("battle.hit", { attacker: nameOf(attacker), target: nameOf(target), damage }),
  };
}

/** Enemy hits back if still alive, then resolves victory / defeat. */
export function finishTurn(state: GameState, turn: Turn, enemyAttacks: boolean): StepResult {
  let { character, enemy } = turn;
  const messages = [...turn.messages];
  const logEntries = [...(turn.logEntries ?? turn.messages)];

  if (enemyAttacks && enemy.hp > 0) {
    const r = hit(enemy, character);
    character = r.target;
    messages.push(r.message);
    logEntries.push(r.message);
  }

  const log = appendLog(state.log, ...logEntries);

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
  log: Message[],
): StepResult {
  const oldLevel = c.level;
  let character = gainXp(c, enemy.xpReward);
  character = addDefeated({ ...character, gold: character.gold + enemy.goldReward }, enemy.id);
  const beforeHeal = character.hp;
  character = heal(character, Math.trunc(maxHp(character.stats, character.level) * VICTORY_HEAL));

  const enemyName = nameOf(enemy);
  const result = [
    msg("battle.victory", { enemy: enemyName }, "good"),
    msg("battle.rewards", { xp: enemy.xpReward, gold: enemy.goldReward }, "good"),
    msg("battle.recover", { hp: character.hp - beforeHeal }, "good"),
  ];
  if (character.level > oldLevel) result.push(msg("battle.levelUp", { level: character.level }, "good"));

  return {
    state: {
      ...state,
      character,
      phase: { kind: "explore" },
      log: appendLog(
        log,
        msg("log.victory", { hero: c.name, enemy: enemyName, xp: enemy.xpReward, gold: enemy.goldReward }),
      ),
    },
    messages: [...messages, ...result],
  };
}

/** Full heal and back to exploring. */
export function defeat(
  state: GameState,
  c: Character,
  enemy: Enemy,
  messages: Message[],
  log: Message[],
): StepResult {
  const character = { ...c, hp: maxHp(c.stats, c.level) };
  const enemyName = nameOf(enemy);
  return {
    state: {
      ...state,
      character,
      phase: { kind: "explore" },
      log: appendLog(log, msg("log.defeat", { hero: c.name, enemy: enemyName })),
    },
    messages: [...messages, msg("battle.defeat.1", { enemy: enemyName }, "bad"), line("battle.defeat.2", "bad")],
  };
}
