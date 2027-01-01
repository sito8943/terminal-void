import { giveRewards } from "../features/rewards";
import { entryOf, type GameData, type QuestData } from "../game-data";
import { fail, line, msg, ref } from "../messages";
import type { Rng } from "../rng";
import type { StepResult } from "../step/types";
import type { Character, GameState, Message } from "../types";
import type { ObjectiveState, QuestEvent, QuestProgress } from "./types";
import { countOf, isOpen, newlyMet, newProgress, progressAfter, withoutOffer } from "./utils";

const questOf = (game: GameData, id: string): QuestData | undefined => entryOf(game.quests ?? {}, id);

/** The quests an NPC gives, in its order of preference. */
export const questsOf = (game: GameData, npc: string): string[] => (entryOf(game.npcs ?? {}, npc)?.quests ?? []).filter((id) => questOf(game, id) !== undefined);

/** The NPC that gives a quest, or undefined if none does. */
export const questGiver = (game: GameData, quest: string): string | undefined => Object.keys(game.npcs ?? {}).find((npc) => questsOf(game, npc).includes(quest));

/** The quests the hero accepted and has not completed, in the order they were accepted. */
export const activeQuests = (state: GameState): string[] => Object.keys(state.quests ?? {});

/** The quests the hero completed, in the order they were completed. */
export const doneQuests = (state: GameState): readonly string[] => state.questsDone ?? [];

/** The quest is for heroes like this one, whatever their level: their class and their race (a subrace counts as its race too). */
function isForHero(game: GameData, c: Character, { classes, races }: QuestData): boolean {
  const race = c.race ?? game.defaultRace ?? "";
  const parent = entryOf(game.races ?? {}, race)?.of;
  return (!classes || classes.includes(c.stats.id)) && (!races || races.includes(race) || (parent !== undefined && races.includes(parent)));
}

/** The hero can have done it, now or later: it is for them, and so is every quest it comes `after`. */
function canEverTake(game: GameData, state: GameState, c: Character, id: string, seen: readonly string[] = []): boolean {
  if (doneQuests(state).includes(id)) return true;
  const quest = questOf(game, id);
  return quest !== undefined && !seen.includes(id) && isForHero(game, c, quest) && (quest.after ?? []).every((before) => canEverTake(game, state, c, before, [...seen, id]));
}

/** Every quest of this NPC the hero can ever take is done, and there is one. */
export function allDone(game: GameData, state: GameState, c: Character, npc: string): boolean {
  const own = questsOf(game, npc).filter((id) => canEverTake(game, state, c, id));
  return own.length > 0 && own.every((id) => doneQuests(state).includes(id));
}

/** It can be offered: not accepted, not done, the hero is of its classes, races and level, and and the quests it comes `after` are done (see `afterDone`). */
export function isQuestAvailable(game: GameData, state: GameState, id: string): boolean {
  const quest = questOf(game, id);
  const c = state.character;
  if (!quest || !c || entryOf(state.quests ?? {}, id)) return false;
  if (!isForHero(game, c, quest) || c.level < (quest.minLevel ?? 1)) return false;
  const done = doneQuests(state);
  return !done.includes(id) && afterDone(game, state, c, quest.after ?? []);
}

/** The quests before it are done: those this hero can ever take, and there must be one unless the list is empty (one quest per class, then one for all). */
function afterDone(game: GameData, state: GameState, c: Character, after: readonly string[]): boolean {
  const theirs = after.filter((before) => canEverTake(game, state, c, before));
  return (after.length === 0 || theirs.length > 0) && theirs.every((before) => doneQuests(state).includes(before));
}

/** Each objective of a quest, for this hero: all met in a done one, none in one not accepted. */
export function objectivesOf(game: GameData, state: GameState, id: string): ObjectiveState[] {
  const quest = questOf(game, id);
  if (!quest) return [];
  const progress = entryOf(state.quests ?? {}, id);
  const done = doneQuests(state).includes(id);
  return quest.objectives.map((objective, i) => {
    const met = done || progress?.met[i] === true;
    const count = countOf(objective);
    const kills = met ? count : (progress?.kills[i] ?? 0);
    return { objective, met, kills, count, open: progress !== undefined && isOpen(quest, progress, i) };
  });
}

/** Every objective is met and only talking to the giver is left. */
export function isQuestReady(game: GameData, state: GameState, id: string): boolean {
  const progress = entryOf(state.quests ?? {}, id);
  return questOf(game, id)?.deliver === true && progress !== undefined && progress.met.every(Boolean);
}

const withProgress = (state: GameState, id: string, progress: QuestProgress): GameState => ({ ...state, quests: { ...state.quests, [id]: progress } });

/** Ends a quest: its rewards, from its giver. */
function completeQuest(game: GameData, state: GameState, c: Character, id: string, rng: Rng): StepResult {
  const giver = questGiver(game, id);
  const from = giver === undefined ? ref("quest", id) : ref("npc", giver);
  const { character, messages } = giveRewards(game, c, from, questOf(game, id)?.rewards ?? [], rng);
  const { [id]: _done, ...quests } = state.quests ?? {};
  return {
    state: { ...state, character, quests, questsDone: [...doneQuests(state), id] },
    messages: [msg("quest.done", { quest: ref("quest", id) }, "good"), ...messages],
  };
}

/** With `inOrder`, an objective just met can open a `go` to the room the hero already stands in: it is met too. */
function hereToo(quest: QuestData, progress: QuestProgress, room: string): QuestProgress {
  const next = progressAfter(quest, progress, { kind: "go", room });
  return next === progress ? progress : hereToo(quest, next, room);
}

/** What happened, for one active quest: the objectives it meets and, with all of them met, its end or the way to it. */
function advanceQuest(game: GameData, state: GameState, c: Character, id: string, event: QuestEvent, rng: Rng): StepResult {
  const quest = questOf(game, id);
  const before = entryOf(state.quests ?? {}, id);
  if (!quest || !before) return { state, messages: [] };
  const after = hereToo(quest, progressAfter(quest, before, event), state.room);
  const met = newlyMet(before, after);
  const who = ref("quest", id);
  // The NPC has its say before the objective is ticked.
  const talked = event.kind === "talk" && met.length > 0 ? [msg("quest.talk", { npc: ref("npc", event.npc), quest: who }, "info")] : [];
  const said: Message[] = [...talked, ...met.map((index) => msg("quest.objective", { quest: who, index }, "good"))];
  const next = after === before ? state : withProgress(state, id, after);
  if (!after.met.every(Boolean)) {
    // One line after all that was met, with what can be done now.
    const indexes = quest.objectives.flatMap((_, i) => (isOpen(quest, after, i) ? [i] : []));
    if (met.length > 0) said.push(msg("quest.next", { quest: who, indexes }, "info"));
    return { state: next, messages: said };
  }
  if (quest.deliver !== true) {
    const done = completeQuest(game, next, c, id, rng);
    return { state: done.state, messages: [...said, ...done.messages] };
  }
  const giver = questGiver(game, id);
  // Talking to the giver hands it in right away: no need to say where to go.
  const room = giver === undefined ? undefined : entryOf(game.npcs ?? {}, giver)?.room;
  if (met.length > 0 && giver !== undefined && room !== undefined && !(event.kind === "talk" && event.npc === giver)) {
    said.push(msg("quest.ready", { quest: who, npc: ref("npc", giver), room: ref("room", room) }, "warn"));
  }
  return { state: next, messages: said };
}

/** Runs one change for each thing, on the state the one before left, and keeps every message. */
function each<T>(items: readonly T[], state: GameState, change: (state: GameState, item: T) => StepResult): StepResult {
  return items.reduce<StepResult>(
    (now, item) => {
      const next = change(now.state, item);
      return { state: next.state, messages: [...now.messages, ...next.messages] };
    },
    { state, messages: [] },
  );
}

/** What happened, for every active quest. */
export const advanceQuests = (game: GameData, state: GameState, c: Character, event: QuestEvent, rng: Rng): StepResult =>
  each(activeQuests(state), state, (now, id) => advanceQuest(game, now, now.character ?? c, id, event, rng));

/** A won battle: every enemy defeated counts, one at a time. */
export const defeatedQuests = (game: GameData, state: GameState, c: Character, enemies: readonly string[], rng: Rng): StepResult =>
  each(enemies, state, (now, enemy) => advanceQuests(game, now, now.character ?? c, { kind: "defeat", enemy }, rng));

/** Hands in every ready quest of this NPC. */
export const handIn = (game: GameData, state: GameState, c: Character, npc: string, rng: Rng): StepResult =>
  each(
    questsOf(game, npc).filter((id) => isQuestReady(game, state, id)),
    state,
    (now, id) => completeQuest(game, now, now.character ?? c, id, rng),
  );

/** The quest an NPC would offer now: the first available one, the ones said "not now" to last. */
export function nextOffer(game: GameData, state: GameState, npc: string): string | undefined {
  const available = questsOf(game, npc).filter((id) => isQuestAvailable(game, state, id));
  return available.find((id) => !state.declined?.includes(id)) ?? available[0];
}

/** `go` objectives for the room the hero is in (one after another with `inOrder`): for a quest just accepted. */
function meetHere(game: GameData, state: GameState, c: Character, id: string, rng: Rng): StepResult {
  return advanceQuest(game, state, c, id, { kind: "go", room: state.room }, rng);
}

/** The offered quest, if its NPC is here and can still make the offer. */
export function standingOffer(game: GameData, state: GameState): string | undefined {
  const { offer } = state;
  if (!offer || entryOf(game.npcs ?? {}, offer.npc)?.room !== state.room) return undefined;
  // One that can't be turned down is never there to be answered.
  if (questOf(game, offer.quest)?.declinable === false) return undefined;
  return questsOf(game, offer.npc).includes(offer.quest) && isQuestAvailable(game, state, offer.quest) ? offer.quest : undefined;
}

/** The hero takes this quest on. What is already true counts at once. */
function startQuest(game: GameData, state: GameState, c: Character, id: string, rng: Rng): StepResult {
  const quest = questOf(game, id);
  if (!quest) return { state, messages: [] };
  const declined = state.declined?.filter((other) => other !== id);
  const taken = withProgress({ ...withoutOffer(state), ...(declined && { declined }) }, id, newProgress(quest));
  const met = meetHere(game, taken, c, id, rng);
  return { state: met.state, messages: [msg("quest.start", { quest: ref("quest", id) }, "good"), ...met.messages] };
}

/** An NPC tells the hero of a quest: it waits for an answer or, one that can't be turned down, starts at once. */
export function offerQuest(game: GameData, state: GameState, c: Character, npc: string, id: string, rng: Rng): StepResult {
  const told = msg("quest.offer", { npc: ref("npc", npc), quest: ref("quest", id) }, "info");
  if (questOf(game, id)?.declinable !== false) return { state: { ...state, offer: { npc, quest: id } }, messages: [told] };
  const started = startQuest(game, state, c, id, rng);
  return { state: started.state, messages: [told, ...started.messages] };
}

/** Takes the offered quest. */
export function acceptQuest(game: GameData, state: GameState, c: Character, rng: Rng): StepResult {
  const id = standingOffer(game, state);
  if (id === undefined) return fail(state, line("error.noOffer", "error"));
  return startQuest(game, state, c, id, rng);
}

/** Says "not now": the quest is offered again after the others. */
export function declineQuest(game: GameData, state: GameState): StepResult {
  const id = standingOffer(game, state);
  if (id === undefined) return fail(state, line("error.noOffer", "error"));
  const declined = [...new Set([...(state.declined ?? []), id])];
  return { state: { ...withoutOffer(state), declined }, messages: [msg("quest.declined", { quest: ref("quest", id) })] };
}
