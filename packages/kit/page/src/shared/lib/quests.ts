import { dataEdit, idsOf, listOf, tableOf, textsOf } from "./data";
import { isSame, textsFile, withoutWords } from "./texts";
import type { Edit, GameTables, NpcData, ObjectiveData, ObjectiveKind, QuestData, TextRow } from "./types";

export const OBJECTIVE_KINDS: readonly ObjectiveKind[] = ["defeat", "go", "talk"];
/** The table each kind of objective picks its target from. */
export const TARGET_TABLES = { defeat: "enemies", go: "rooms", talk: "npcs" } as const satisfies Record<ObjectiveKind, string>;

type QuestSwitch = "inOrder" | "deliver" | "declinable";

/** What a quest without the switch does. */
const QUEST_SWITCH_DEFAULTS: Readonly<Record<QuestSwitch, boolean>> = { inOrder: false, deliver: false, declinable: true };

const questAt = (data: GameTables, id: string): QuestData => tableOf(tableOf(data.quests)[id]);
const npcAt = (data: GameTables, id: string): NpcData => tableOf(tableOf(data.npcs)[id]);

export const objectivesOf = (data: GameTables, quest: string): readonly ObjectiveData[] => listOf(questAt(data, quest).objectives).map((one) => tableOf(one) as ObjectiveData);
export const kindOfObjective = (objective: ObjectiveData): ObjectiveKind | undefined => OBJECTIVE_KINDS.find((kind) => objective[kind] !== undefined);
export function targetOf(objective: ObjectiveData): string {
  const kind = kindOfObjective(objective);
  return kind === undefined ? "" : String(objective[kind]);
}
/** A new objective of a kind, with the first target there is. */
export function newObjective(data: GameTables, kind: ObjectiveKind): ObjectiveData | undefined {
  const target = idsOf(data[TARGET_TABLES[kind]])[0];
  return target === undefined ? undefined : { [kind]: target };
}
/** The people a quest asks to talk to, each once. */
export const talkedIn = (data: GameTables, quest: string): string[] => [...new Set(objectivesOf(data, quest).flatMap(({ talk }) => (talk === undefined ? [] : [talk])))];

/** The quests a person gives, in order of preference. */
export const questsOf = (data: GameTables, npc: string): readonly string[] => textsOf(npcAt(data, npc).quests);
export const setQuests = (data: GameTables, npc: string, quests: readonly string[]): Edit[] => [dataEdit(data, "npcs", [npc, "quests"], quests.length > 0 ? quests : null)];
/** Who gives a quest: one at most. */
export const giverOf = (data: GameTables, quest: string): string | undefined => idsOf(data.npcs).find((npc) => questsOf(data, npc).includes(quest));
/** The quests to complete before this one. */
export const questsBefore = (data: GameTables, quest: string): readonly string[] => textsOf(questAt(data, quest).after);
export const setQuestsBefore = (data: GameTables, quest: string, before: readonly string[]): Edit[] => [dataEdit(data, "quests", [quest, "after"], before.length > 0 ? before : null)];

/** The classes or races a quest is only for; none: for any. */
export const questFor = (data: GameTables, quest: string, key: "classes" | "races"): readonly string[] => textsOf(questAt(data, quest)[key]);
export const setQuestFor = (data: GameTables, quest: string, key: "classes" | "races", ids: readonly string[]): Edit[] => [dataEdit(data, "quests", [quest, key], ids.length > 0 ? ids : null)];
/** The level a quest is offered from, if it says one. */
export const questLevel = (data: GameTables, quest: string): number | null => questAt(data, quest).minLevel ?? null;
/** The first level is what no level means, so it isn't written. */
export const setQuestLevel = (data: GameTables, quest: string, level: number | null): Edit[] => [dataEdit(data, "quests", [quest, "minLevel"], level === null || level <= 1 ? null : level)];

export const setQuestSwitch = (data: GameTables, quest: string, key: QuestSwitch, isOn: boolean): Edit[] => [dataEdit(data, "quests", [quest, key], isOn === QUEST_SWITCH_DEFAULTS[key] ? null : isOn)];

/** A switch of a quest, as the game reads it. */
export const questSwitch = (row: QuestData, key: QuestSwitch): boolean => row[key] ?? QUEST_SWITCH_DEFAULTS[key];
export const rewardsOf = (data: GameTables, quest: string): readonly Readonly<Record<string, unknown>>[] => listOf(questAt(data, quest).rewards).map(tableOf);
export const setRewards = (data: GameTables, quest: string, rewards: readonly Readonly<Record<string, unknown>>[]): Edit[] => [dataEdit(data, "quests", [quest, "rewards"], rewards.length > 0 ? rewards : null)];

/** The quests whose objectives name this enemy, room or person. */
export const questsAbout = (data: GameTables, kind: ObjectiveKind, id: string): string[] => idsOf(data.quests).filter((quest) => objectivesOf(data, quest).some((objective) => objective[kind] === id));
export const questsRewarding = (data: GameTables, item: string): string[] => idsOf(data.quests).filter((quest) => rewardsOf(data, quest).some((reward) => reward.item === item));

const labelsPath = (quest: string) => ["content", "quests", quest, "objectives"];
const labelsRow = (texts: readonly TextRow[], quest: string) => texts.find((row) => isSame(row.path, labelsPath(quest)));
/** The label a language writes over each objective; empty where it writes none. */
export const labelsIn = (texts: readonly TextRow[], lang: string, quest: string): readonly string[] => textsOf(labelsRow(texts, quest)?.values[lang]);

/** A list of labels with no empty ones at its end; nothing written at all is no list. */
function labelsEdit(texts: readonly TextRow[], lang: string, quest: string, labels: readonly string[]): Edit[] {
  const last = labels.findLastIndex((label) => label !== "");
  const next = labels.slice(0, last + 1);
  const was = labelsRow(texts, quest)?.values[lang] ?? null;
  if (next.length === 0) return was === null ? [] : withoutWords(texts, [lang], labelsPath(quest));
  return isSame(next, was) ? [] : [{ file: textsFile(lang), path: labelsPath(quest), value: next, was }];
}

export function setLabel(data: GameTables, texts: readonly TextRow[], lang: string, quest: string, index: number, label: string): Edit[] {
  const written = labelsIn(texts, lang, quest);
  const all = objectivesOf(data, quest).map((_, at) => (at === index ? label.trim() : (written[at] ?? "")));
  return labelsEdit(texts, lang, quest, all);
}

/** The objectives, and the labels moving with them. `from`: where each one of the new list was (undefined: it is new). */
export function setObjectives(data: GameTables, texts: readonly TextRow[], langs: readonly string[], quest: string, objectives: readonly ObjectiveData[], from: readonly (number | undefined)[]): Edit[] {
  const labels = langs.flatMap((lang) => {
    const written = labelsIn(texts, lang, quest);
    if (written.length === 0) return [];
    return labelsEdit(texts, lang, quest, from.map((old) => (old === undefined ? "" : (written[old] ?? ""))));
  });
  return [dataEdit(data, "quests", [quest, "objectives"], objectives), ...labels];
}

/** What leaves with a quest: the people who give it, and the quests that wait for it, stop naming it. */
export const withoutQuest = (data: GameTables, quest: string): Edit[] => [
  ...idsOf(data.npcs)
    .filter((npc) => questsOf(data, npc).includes(quest))
    .flatMap((npc) => setQuests(data, npc, questsOf(data, npc).filter((one) => one !== quest))),
  ...idsOf(data.quests)
    .filter((other) => other !== quest && questsBefore(data, other).includes(quest))
    .flatMap((other) => setQuestsBefore(data, other, questsBefore(data, other).filter((one) => one !== quest))),
];

/** The quests only for this class or race. */
export const questsFor = (data: GameTables, key: "classes" | "races", id: string): string[] => idsOf(data.quests).filter((quest) => questFor(data, quest, key).includes(id));

/** The lines quests have for a person who is not there any more. */
export const withoutTalker = (data: GameTables, texts: readonly TextRow[], langs: readonly string[], npc: string): Edit[] =>
  idsOf(data.quests).flatMap((quest) => withoutWords(texts, langs, ["content", "quests", quest, "talk", npc]));

/** Where a new quest starts: somewhere to go, or else someone to beat or to talk to. */
export function firstObjectives(data: GameTables): ObjectiveData[] {
  const first = (["go", "defeat", "talk"] as const).map((kind) => newObjective(data, kind)).find((one) => one !== undefined);
  return first === undefined ? [] : [first];
}

/** The list with one of them somewhere else. */
export function moved<T>(list: readonly T[], from: number, to: number): T[] {
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}
