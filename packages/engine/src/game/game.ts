import { createCharacter, isPlayable, playableSubracesOf, validateName } from "../character";
import { entryOf, type GameData } from "../game-data";
import { fail, line, msg, ref } from "../messages";
import type { StepResult } from "../step/types";
import type { GameState } from "../types";

export function createGame({ startRoom }: GameData): GameState {
  return { character: null, phase: { kind: "explore" }, room: startRoom, respawn: startRoom, visited: [startRoom], searched: [], log: [] };
}

/** Validates the name and replaces any current character with a new one. */
export function newGame(game: GameData, state: GameState, rawName: string, classKey: string, raceKey?: string, genderKey?: string): StepResult {
  const name = rawName.trim();
  const error = validateName(name);
  if (error) return fail(state, error);
  if (!entryOf(game.classes, classKey)) return fail(state, msg("error.unknownClass", { class: classKey }, "error"));
  if (raceKey !== undefined && !entryOf(game.races ?? {}, raceKey)) return fail(state, msg("error.unknownRace", { race: raceKey }, "error"));
  // A race with playable subraces is picked by one of them; otherwise it has to be playable itself.
  if (raceKey !== undefined && playableSubracesOf(game, raceKey).length > 0) return fail(state, msg("error.pickSubrace", { race: ref("race", raceKey) }, "error"));
  if (raceKey !== undefined && !isPlayable(game, raceKey)) return fail(state, msg("error.notPlayable", { race: ref("race", raceKey) }, "error"));
  if (genderKey !== undefined && !entryOf(game.genders ?? {}, genderKey)) return fail(state, msg("error.unknownGender", { gender: genderKey }, "error"));

  const character = createCharacter(game, name, classKey, raceKey, genderKey);
  const { gender } = character;
  const { given: _given, quests: _quests, questsDone: _done, declined: _declined, offer: _offer, ...rest } = state;
  return {
    state: { ...rest, character, phase: { kind: "explore" }, room: game.startRoom, respawn: game.startRoom, visited: [game.startRoom], searched: [] },
    messages: [
      msg("game.welcome", { hero: name, class: { ...ref("class", character.stats.id), ...(gender !== undefined && { gender }) } }, "good"),
      line("game.waiting", "good"),
      msg("game.carry", { weapon: ref("item", character.weapon.id), potions: character.inventory.filter((i) => i.type === "potion").length }, "good"),
      line("game.begins", "good"),
    ],
  };
}
