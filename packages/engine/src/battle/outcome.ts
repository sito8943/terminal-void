// How a step in battle ends: escape, victory, defeat, or the battle goes on.

import { lookup, type GameData } from "../game-data";
import { appendLog } from "../log";
import { line, msg, namesOf, ref } from "../messages";
import { gainXp } from "../character";
import { levelUpMessages } from "../progress";
import { defeatedQuests } from "../quests/quests";
import type { Rng } from "../rng";
import { sparRules } from "../spar/spar";
import { maxHp, maxMp, xpToNextLevel } from "../stats";
import type { StepResult } from "../step/types";
import type { Character, Enemy, GameState, Message } from "../types";
import type { BattleSpar, Turn } from "./types";
import { alive } from "./utils";

/** Ends the step: escape, victory, defeat, or the battle goes on. Rewards were already given as each enemy fell (damage.ts). */
export function resolve(game: GameData, state: GameState, t: Turn, rng: Rng): StepResult {
  const log = appendLog(state.log, ...t.log);
  const beaten = t.enemies.some((e) => e.final && e.hp <= 0);
  if (t.escaped) {
    // Nobody stays in the boss's room without defeating it: the hero runs back out.
    const room = alive(t.enemies).some((e) => e.boss) ? (lookup(game, "rooms", state.room).exits[0] ?? state.room) : state.room;
    const back = room === state.room ? [] : [msg("move.room", { room: ref("room", room) }, "story")];
    return withEnding({ state: { ...state, character: t.character, phase: { kind: "explore" }, room, log }, messages: [...t.messages, ...back] }, beaten);
  }
  // Everyone may fall at once, to something for everyone: then the hero has fallen.
  if (alive(t.enemies).length === 0 && t.character.hp > 0) return withEnding(t.spar ? sparWon(game, state, t.character, t.enemies, t.spar, t.messages, log, rng) : won(game, state, t, log, rng), beaten);
  if (t.character.hp <= 0) {
    const lost = t.spar?.onLoss === "keep" ? sparLost(game, state, t.character, t.enemies, t.messages, log) : defeat(game, state, t.character, alive(t.enemies).length > 0 ? alive(t.enemies) : t.enemies, t.messages, log);
    return withEnding(lost, beaten);
  }
  return {
    state: { ...state, character: t.character, phase: { kind: "battle", enemies: t.enemies, order: t.order, budget: t.budget, effects: t.effects, ...(t.spar && { spar: t.spar }) }, log },
    messages: t.messages,
  };
}

/** A victory, and what it does for the quests. */
function won(game: GameData, state: GameState, t: Turn, log: Message[], rng: Rng): StepResult {
  const result = victory(state, t.character, t.enemies, t.messages, log);
  const quests = defeatedQuests(game, result.state, t.character, t.enemies.map((e) => e.id), rng);
  return { state: quests.state, messages: [...result.messages, ...quests.messages] };
}

/** The story's ending once the boss has fallen, however the fight with its dead went. */
function withEnding(result: StepResult, beaten: boolean): StepResult {
  const hero = result.state.character;
  if (!beaten || !hero) return result;
  const ending = [line("boss.ending.1", "story"), line("boss.ending.2", "story"), msg("boss.ending.3", { hero: hero.name }, "story"), line("boss.after", "story")];
  return { ...result, messages: [...result.messages, ...ending] };
}

/** Back to exploring, with the whole fight in the log. No healing: rest for that. */
export function victory(
  state: GameState,
  character: Character,
  enemies: Enemy[],
  messages: Message[],
  log: Message[],
): StepResult {
  const xp = enemies.reduce((sum, e) => sum + e.xpReward, 0);
  const gold = enemies.reduce((sum, e) => sum + e.goldReward, 0);
  const entry = msg("log.victory", { hero: character.name, enemy: namesOf(enemies), xp, gold });
  return { state: { ...state, character, phase: { kind: "explore" }, log: appendLog(log, entry) }, messages };
}

/** After a practice fight the hero is rested again: full HP and MP. */
const rested = (game: GameData, c: Character): Character => ({ ...c, hp: maxHp(game, c.stats, c.level), mp: maxMp(game, c.stats, c.level) });

/** A won sparring fight: a share of the XP to the next level (none at the last one), no gold. Beating an enemy the room names counts for quests. */
function sparWon(game: GameData, state: GameState, c: Character, enemies: Enemy[], { xpShare }: BattleSpar, messages: Message[], log: Message[], rng: Rng): StepResult {
  const need = xpToNextLevel(game, c.level);
  const xp = Number.isFinite(need) ? Math.floor(need * xpShare) : 0;
  const learned = gainXp(game, c, xp);
  const character = rested(game, learned);
  const names = namesOf(enemies);
  const listed = sparRules(game, state.room)?.enemies ?? [];
  const beaten = enemies.filter((e) => !e.hero && listed.includes(e.id)).map((e) => e.id);
  const after: GameState = { ...state, character, phase: { kind: "explore" }, log: appendLog(log, msg("log.sparWon", { hero: c.name, enemy: names, xp })) };
  const quests = defeatedQuests(game, after, character, beaten, rng);
  return { state: quests.state, messages: [...messages, msg("spar.won", { enemy: names, xp }, "good"), ...levelUpMessages(game, c, learned), ...quests.messages] };
}

/** A lost sparring fight that costs nothing: the hero stays in the room, rested, and keeps their gold and items. */
function sparLost(game: GameData, state: GameState, c: Character, enemies: Enemy[], messages: Message[], log: Message[]): StepResult {
  const names = namesOf(enemies);
  return {
    state: { ...state, character: rested(game, c), phase: { kind: "explore" }, log: appendLog(log, msg("log.sparLost", { hero: c.name, enemy: names })) },
    messages: [...messages, msg("spar.lost", { enemy: names }, "warn")],
  };
}

/** `enemies`: the ones still standing. Wake up at the respawn room (last camp, else the start room) with full HP and MP but lose part of the gold, then back to exploring. */
export function defeat(
  game: GameData,
  state: GameState,
  c: Character,
  enemies: Enemy[],
  messages: Message[],
  log: Message[],
): StepResult {
  const lost = Math.floor(c.gold * game.rules.defeatGoldLoss);
  const character = { ...c, hp: maxHp(game, c.stats, c.level), mp: maxMp(game, c.stats, c.level), gold: c.gold - lost };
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
