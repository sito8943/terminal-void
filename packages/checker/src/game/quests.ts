// Quests: the shape of a row, who gives each one and what comes after what. The ids they name are checked with the other references.

import { isObj, list, num, obj, rowsOf, str, textsOf, type Obj } from "../data";
import { error, warning } from "../report";
import type { Problem } from "../types";

/** What an objective can ask for. Exactly one of them. */
const ASKS = ["defeat", "go", "talk"];

function objectiveProblems(value: unknown, where: string): Problem[] {
  const objective = obj(value);
  if (ASKS.filter((ask) => objective[ask] !== undefined).length !== 1) return [error(where, `An objective is one of { "defeat": enemy }, { "go": room } or { "talk": NPC }.`)];
  const { count } = objective;
  if (count === undefined) return [];
  if (objective.defeat === undefined) return [warning(`${where}.count`, `Only "defeat" counts: this is not used.`)];
  const n = num(count);
  return n !== undefined && Number.isInteger(n) && n > 0 ? [] : [error(`${where}.count`, "This is how many to defeat: a whole number, 1 or more.")];
}

function shapeProblems(id: string, quest: Obj): Problem[] {
  const where = `quests.${id}`;
  const { objectives, after, rewards } = quest;
  const asked =
    Array.isArray(objectives) && objectives.length > 0
      ? objectives.flatMap((objective, i) => objectiveProblems(objective, `${where}.objectives[${i}]`))
      : [error(`${where}.objectives`, "A quest needs at least one objective, in a list.")];
  const switches = ["inOrder", "deliver", "declinable"].flatMap((key) => (quest[key] === undefined || typeof quest[key] === "boolean" ? [] : [error(`${where}.${key}`, "This is true or false.")]));
  const before = after === undefined || (Array.isArray(after) && after.every((other) => str(other) !== undefined)) ? [] : [error(`${where}.after`, "This is a list of quest ids, the ones to complete first.")];
  const given = rewards === undefined || (Array.isArray(rewards) && rewards.every(isObj)) ? [] : [error(`${where}.rewards`, `This is a list of rewards, like the "rewards" of a room feature.`)];
  const conditions = ["classes", "races"].flatMap((key) => {
    const value = quest[key];
    return value === undefined || (Array.isArray(value) && value.length > 0 && value.every((other) => str(other) !== undefined)) ? [] : [error(`${where}.${key}`, `This is a list of ids: who is offered it. Without "${key}", anyone.`)];
  });
  const level = quest.minLevel === undefined ? undefined : num(quest.minLevel);
  const from = quest.minLevel === undefined || (level !== undefined && Number.isInteger(level) && level > 0) ? [] : [error(`${where}.minLevel`, "This is the hero's level it is offered from: a whole number, 1 or more.")];
  return [...asked, ...switches, ...before, ...conditions, ...from, ...given];
}

/** A quest has one giver at most; without one it is never offered. */
function giverProblems(game: Obj): Problem[] {
  const givers = new Map<string, string>();
  const twice: Problem[] = [];
  for (const [npc, row] of rowsOf(game.npcs)) {
    for (const [i, quest] of list(row.quests).entries()) {
      const id = str(quest);
      if (id === undefined) continue;
      const first = givers.get(id);
      if (first === undefined) givers.set(id, npc);
      else if (first !== npc) twice.push(error(`npcs.${npc}.quests[${i}]`, `"${first}" already gives "${id}": a quest has one giver.`));
    }
  }
  const nobody = rowsOf(game.quests)
    .filter(([id]) => !givers.has(id))
    .map(([id]) => warning(`quests.${id}`, `No NPC gives it, so nobody can take it. Add it to the "quests" of an NPC.`));
  return [...twice, ...nobody];
}

/** Quests that wait for each other are never offered. Each circle is said once. */
function cycles(game: Obj): Problem[] {
  const before = new Map(rowsOf(game.quests).map(([id, quest]) => [id, textsOf(quest.after, "").map(({ id: other }) => String(other))]));
  const seen = new Set<string>();
  const found: Problem[] = [];
  const visit = (id: string, path: readonly string[]): void => {
    const at = path.indexOf(id);
    if (at >= 0) {
      found.push(error(`quests.${id}.after`, `These quests wait for each other, so none of them is ever offered: ${[...path.slice(at), id].join(" → ")}.`));
      return;
    }
    if (seen.has(id)) return;
    for (const other of before.get(id) ?? []) visit(other, [...path, id]);
    seen.add(id);
  };
  for (const id of before.keys()) visit(id, []);
  return found;
}

/**
 * A hero has one class. As in the engine, a quest it comes `after` counts only when that hero can take it, and one of them must:
 * a class reaches a quest when the quest is for it and, if it waits for others, it reaches one of those. No class: nobody gets it.
 */
function noClass(game: Obj): Problem[] {
  const rows = new Map(rowsOf(game.quests));
  const classes = rowsOf(game.classes).map(([id]) => id);
  const reaches = (cls: string, id: string, seen: readonly string[]): boolean => {
    const quest = rows.get(id);
    if (quest === undefined || seen.includes(id)) return false;
    const only = list(quest.classes);
    if (only.length > 0 && !only.includes(cls)) return false;
    const after = textsOf(quest.after, "").map(({ id: before }) => String(before));
    return after.length === 0 || after.some((before) => reaches(cls, before, [...seen, id]));
  };
  if (classes.length === 0) return [];
  return [...rows.keys()].flatMap((id) =>
    classes.some((cls) => reaches(cls, id, [])) ? [] : [warning(`quests.${id}.after`, "No class can take it and every quest before it, so it is never offered.")],
  );
}

export const quests = (game: Obj): Problem[] => [...rowsOf(game.quests).flatMap(([id, quest]) => shapeProblems(id, quest)), ...giverProblems(game), ...cycles(game), ...noClass(game)];
