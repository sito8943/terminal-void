import { activeQuests, doneQuests, entryOf, isQuestReady, objectivesOf, questGiver, type GameData, type GameState, type ObjectiveState } from "@terminal-void/engine";
import { objectiveLabel, resolveName, type Locale } from "@/lang";
import { GAME } from "@/shared/lib/game";
import type { ScreenView } from "@/shared/views/types";
import { backOption } from "@/shared/views/utils";

const questName = (t: Locale, id: string): string => resolveName(t, { ref: "quest", id });

/** "✓" met, "○" to do now, "·" waiting for the ones before it. */
const mark = ({ met, open }: ObjectiveState): string => (met ? "✓" : open ? "○" : "·");

/** An accepted quest: what it is, who asked and where they are, how each objective stands and, once ready, where to go. */
function activeText(t: Locale, data: GameData, game: GameState, id: string): string {
  const words = entryOf(t.content.quests ?? {}, id);
  const giver = questGiver(data, id);
  const npc = giver === undefined ? undefined : resolveName(t, { ref: "npc", id: giver });
  const room = giver === undefined ? undefined : entryOf(data.npcs ?? {}, giver)?.room;
  const objectives = objectivesOf(data, game, id).map((state, i) => {
    const label = objectiveLabel(t, state.objective, words?.objectives?.[i]);
    // A label of the game's may not say how many.
    const tally = state.count > 1 ? ` (${state.kills}/${state.count})` : "";
    return `  ${mark(state)} ${label}${tally}`;
  });
  return [
    questName(t, id),
    ...(words?.description ? [`  ${words.description}`] : []),
    ...(npc !== undefined && room !== undefined ? [`  ${t.ui.lines.quests.from(npc, resolveName(t, { ref: "room", id: room }))}`] : []),
    ...objectives,
    ...(npc !== undefined && isQuestReady(data, game, id) ? [`  ${t.ui.lines.quests.ready(npc)}`] : []),
  ].join("\n");
}

/** The journal: the quests taken, then the names of the completed ones. */
export function questsView(t: Locale, game: GameState, data: GameData = GAME): ScreenView {
  const active = activeQuests(game).map((id) => activeText(t, data, game, id));
  const done = doneQuests(game).map((id) => `  ✓ ${questName(t, id)}`);
  const lines = [...active, ...(done.length ? [[t.ui.lines.quests.done, ...done].join("\n")] : [])];
  return {
    title: t.ui.titles.quests,
    tone: "info",
    lines: lines.length ? lines : [t.ui.lines.quests.empty],
    instant: true,
    fromTop: true,
    options: [backOption(t)],
  };
}
