// How a step in battle ends: escape, victory, defeat, or the battle goes on.

import { addDefeated, gainXp, winLegendary } from "../character";
import { DEFEAT_GOLD_LOSS, ROOMS } from "../data";
import { appendLog } from "../log";
import { line, msg, namesOf, ref } from "../messages";
import { levelUpMessages } from "../progress";
import { maxHp, maxMp } from "../stats";
import type { StepResult } from "../step/types";
import type { Character, Enemy, GameState, Message } from "../types";
import type { Turn } from "./types";
import { alive } from "./utils";

/** Ends the step: escape, victory, defeat, or the battle goes on. */
export function resolve(state: GameState, t: Turn): StepResult {
  const log = appendLog(state.log, ...t.log);
  if (t.escaped) {
    // Nobody stays in the boss's room without defeating it: the hero runs back out.
    const room = t.enemies.some((e) => e.boss) ? (ROOMS[state.room].exits[0] ?? state.room) : state.room;
    const back = room === state.room ? [] : [msg("move.room", { room: ref("room", room) }, "story")];
    return { state: { ...state, character: t.character, phase: { kind: "explore" }, room, log }, messages: [...t.messages, ...back] };
  }
  if (alive(t.enemies).length === 0) return victory(state, t.character, t.enemies, t.messages, log);
  if (t.character.hp <= 0) return defeat(state, t.character, alive(t.enemies), t.messages, log);
  return {
    state: { ...state, character: t.character, phase: { kind: "battle", enemies: t.enemies, order: t.order, budget: t.budget, effects: t.effects }, log },
    messages: t.messages,
  };
}

/** XP and gold of the whole group, records the enemies. No healing: rest for that (roadmap step 2). */
export function victory(
  state: GameState,
  c: Character,
  enemies: Enemy[],
  messages: Message[],
  log: Message[],
): StepResult {
  const xp = enemies.reduce((sum, e) => sum + e.xpReward, 0);
  const gold = enemies.reduce((sum, e) => sum + e.goldReward, 0);
  const leveled = gainXp(c, xp);
  const winner = enemies.reduce((h, e) => addDefeated(h, e.id), { ...leveled, gold: leveled.gold + gold });
  const boss = enemies.some((e) => e.boss);
  const prize = boss ? winLegendary(winner) : null;
  const character = prize?.character ?? winner;

  const result: Message[] = [
    msg("battle.rewards", { xp, gold }, "good"),
    ...levelUpMessages(c, character),
    ...(prize ? [msg("boss.loot", { weapon: ref("weapon", prize.weapon.id) }, "good")] : []),
    ...(boss ? [line("boss.ending.1", "story"), line("boss.ending.2", "story"), msg("boss.ending.3", { hero: c.name }, "story"), line("boss.title", "good"), line("boss.after", "story")] : []),
  ];

  return {
    state: {
      ...state,
      character,
      phase: { kind: "explore" },
      log: appendLog(
        log,
        msg("log.victory", { hero: c.name, enemy: namesOf(enemies), xp, gold }),
      ),
    },
    messages: [...messages, ...result],
  };
}

/** `enemies`: the ones still standing. Wake up at the respawn room (last camp, else START_ROOM) with full HP and MP but lose DEFEAT_GOLD_LOSS of the gold, then back to exploring. */
export function defeat(
  state: GameState,
  c: Character,
  enemies: Enemy[],
  messages: Message[],
  log: Message[],
): StepResult {
  const lost = Math.floor(c.gold * DEFEAT_GOLD_LOSS);
  const character = { ...c, hp: maxHp(c.stats, c.level), mp: maxMp(c.stats, c.level), gold: c.gold - lost };
  const names = namesOf(enemies);
  const penalty = lost > 0 ? [msg("battle.goldLost", { gold: lost, total: character.gold }, "bad")] : [];
  return {
    state: {
      ...state,
      character,
      phase: { kind: "explore" },
      room: state.respawn,
      log: appendLog(log, msg("log.defeat", { hero: c.name, enemy: names, gold: lost })),
    },
    messages: [
      ...messages,
      Array.isArray(names) ? line("battle.defeat.group", "bad") : msg("battle.defeat.1", { enemy: names }, "bad"),
      msg("battle.defeat.2", { room: ref("room", state.respawn) }, "bad"),
      ...penalty,
    ],
  };
}
