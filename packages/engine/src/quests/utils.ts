import type { QuestData, QuestObjective } from "../game-data";
import type { GameState } from "../types";
import type { QuestEvent, QuestProgress } from "./types";

/** How many it takes to meet an objective. */
export const countOf = (objective: QuestObjective): number => ("defeat" in objective ? (objective.count ?? 1) : 1);

/** A quest just accepted. */
export const newProgress = ({ objectives }: QuestData): QuestProgress => ({ met: objectives.map(() => false), kills: objectives.map(() => 0) });

/** Whether the objective at `index` can progress: not met yet and, with `inOrder`, the first one like that. */
export const isOpen = (quest: QuestData, { met }: QuestProgress, index: number): boolean => !met[index] && (quest.inOrder !== true || met.indexOf(false) === index);

/** Whether this is what the objective asks for. */
const matches = (objective: QuestObjective, event: QuestEvent): boolean =>
  (event.kind === "go" && "go" in objective && objective.go === event.room) ||
  (event.kind === "talk" && "talk" in objective && objective.talk === event.npc) ||
  (event.kind === "defeat" && "defeat" in objective && objective.defeat === event.enemy);

/** The progress after something happened: it counts for the objectives that were open before it. */
export function progressAfter(quest: QuestData, progress: QuestProgress, event: QuestEvent): QuestProgress {
  const hits = quest.objectives.map((objective, i) => isOpen(quest, progress, i) && matches(objective, event));
  if (!hits.includes(true)) return progress;
  const kills = progress.kills.map((n, i) => (hits[i] && event.kind === "defeat" ? n + 1 : n));
  const met = quest.objectives.map((objective, i) => progress.met[i] === true || (hits[i] === true && (event.kind !== "defeat" || (kills[i] ?? 0) >= countOf(objective))));
  return { met, kills };
}

/** The indexes of the objectives met between two moments. */
export const newlyMet = (before: QuestProgress, after: QuestProgress): number[] => after.met.flatMap((met, i) => (met && !before.met[i] ? [i] : []));

/** The state with no offer. */
export function withoutOffer(state: GameState): GameState {
  if (!state.offer) return state;
  const { offer: _offer, ...rest } = state;
  return rest;
}
