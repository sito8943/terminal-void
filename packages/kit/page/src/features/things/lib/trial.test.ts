import { expect, it } from "vitest";
import { newGameFiles, memoryFolder, readGameFiles } from "@terminal-void/project";
import type { GameTables } from "@/shared/lib";
import { battleOf, newTrial, play, targetsOf, type Trial } from "./trial";

const SPARK = { classes: { adventurer: 2 }, cost: "action", uses: 2, effects: [{ do: "heal", to: "ally", perLevel: 3 }, { do: "damage", to: "enemy", dice: "2d8", save: "con", dcStat: "wis" }] };

/** The game the studio starts a new one with, with these skills. */
async function gameWith(skills: Record<string, unknown>): Promise<GameTables> {
  const { data } = await readGameFiles(memoryFolder(newGameFiles({ id: "trial", name: "Trial", prefab: true })));
  return { ...data, skills };
}

const started = (data: GameTables, skill = "spark"): Trial => {
  const trial = newTrial(data, skill, 7);
  if (!trial) throw new Error("no trial");
  return trial;
};

it("plays the skill with the game's own rules, on whoever it is used on", async () => {
  const trial = started(await gameWith({ spark: SPARK }));
  expect(targetsOf(trial, "spark")).toEqual(["hero", 0, 1]);
  expect(play(trial, { type: "skill", skill: "spark", target: "hero" }).changes).toEqual([{ what: "hp", who: "hero", by: 6 }]);
  const { trial: after, changes } = play(trial, { type: "skill", skill: "spark", target: 1 });
  expect(changes).toMatchObject([{ what: "hp", who: 1 }]);
  expect(battleOf(after.state)?.enemies[0]?.hp).toBe(30);
  // The action is spent: nobody can be picked until the next turn.
  expect(targetsOf(after, "spark")).toBeNull();
});

it("says what a move gave besides HP", async () => {
  const trial = started(await gameWith({ surge: { classes: { adventurer: 1 }, cost: "free", effects: [{ do: "extraActions", count: 1 }, { do: "aim" }] } }), "surge");
  expect(targetsOf(trial, "surge")).toEqual([]);
  expect(play(trial, { type: "skill", skill: "surge" }).changes).toEqual([{ what: "actions", who: "hero", by: 1 }, { what: "aiming", who: "hero" }]);
});

it("doesn't tell the actions a new turn gives back", async () => {
  const trial = started(await gameWith({ spark: SPARK }));
  const { trial: spent } = play(trial, { type: "skill", skill: "spark", target: 0 });
  const { trial: next, changes } = play(spent, { type: "endTurn" });
  expect(battleOf(next.state)?.effects.round).toBe(2);
  expect(changes.filter(({ what }) => what !== "hp")).toEqual([]);
  expect(targetsOf(next, "spark")).toEqual(["hero", 0, 1]);
});

it("needs a class that learns it, and a game that can be played", async () => {
  const data = await gameWith({ howl: { cost: "bonus", effects: [{ do: "heal", dice: "1d6" }] }, spark: SPARK });
  expect(newTrial(data, "howl", 1)).toBeNull();
  expect(newTrial({ ...data, enemies: {} }, "spark", 1)).toBeNull();
  expect(newTrial({ ...data, classes: {} }, "spark", 1)).toBeNull();
});
