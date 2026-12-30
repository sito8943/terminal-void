import { expect, it } from "vitest";
import { newGameFiles, memoryFolder, readGameFiles } from "@terminal-void/project";
import type { GameTables } from "@/shared/lib";
import { actionOf, battleOf, newTrial, play, targetsOf, type Trial } from "./trial";

const SPARK = { classes: { adventurer: 2 }, cost: "action", uses: 2, effects: [{ do: "heal", to: "ally", perLevel: 3 }, { do: "damage", to: "enemy", dice: "2d8", save: "con", dcStat: "wis" }] };

/** The game the studio starts a new one with, with these skills. */
async function gameWith(skills: Record<string, unknown>): Promise<GameTables> {
  const { data } = await readGameFiles(memoryFolder(newGameFiles({ id: "trial", name: "Trial", prefab: true })));
  return { ...data, skills };
}

const started = (data: GameTables, skill = "spark"): Trial => {
  const trial = newTrial(data, { table: "skills", id: skill }, 7);
  if (!trial) throw new Error("no trial");
  return trial;
};

it("plays the skill with the game's own rules, on whoever it is used on", async () => {
  const trial = started(await gameWith({ spark: SPARK }));
  expect(targetsOf(trial, { table: "skills", id: "spark" })).toEqual(["hero", 0, 1]);
  expect(play(trial, { type: "skill", skill: "spark", target: "hero" }).changes).toEqual([{ what: "hp", who: "hero", by: 6 }]);
  const { trial: after, changes } = play(trial, { type: "skill", skill: "spark", target: 1 });
  expect(changes).toMatchObject([{ what: "hp", who: 1 }]);
  expect(battleOf(after.state)?.enemies[0]?.hp).toBe(30);
  // The action is spent: nobody can be picked until the next turn.
  expect(targetsOf(after, { table: "skills", id: "spark" })).toBeNull();
});

it("says what a move gave besides HP", async () => {
  const trial = started(await gameWith({ surge: { classes: { adventurer: 1 }, cost: "free", effects: [{ do: "moreActions", count: 1 }, { do: "roll", gives: "advantage" }] } }), "surge");
  expect(targetsOf(trial, { table: "skills", id: "surge" })).toEqual([]);
  expect(play(trial, { type: "skill", skill: "surge" }).changes).toEqual([{ what: "actions", who: "hero", by: 1 }, { what: "aiming", who: "hero" }]);
});

it("doesn't tell the actions a new turn gives back", async () => {
  const trial = started(await gameWith({ spark: SPARK }));
  const { trial: spent } = play(trial, { type: "skill", skill: "spark", target: 0 });
  const { trial: next, changes } = play(spent, { type: "endTurn" });
  expect(battleOf(next.state)?.effects.round).toBe(2);
  expect(changes.filter(({ what }) => what !== "hp")).toEqual([]);
  expect(targetsOf(next, { table: "skills", id: "spark" })).toEqual(["hero", 0, 1]);
});

it("needs a class that learns it, and a game that can be played", async () => {
  const data = await gameWith({ howl: { cost: "bonus", effects: [{ do: "heal", dice: "1d6" }] }, spark: SPARK });
  expect(newTrial(data, { table: "skills", id: "howl" }, 1)).toBeNull();
  expect(newTrial({ ...data, enemies: {} }, { table: "skills", id: "spark" }, 1)).toBeNull();
  expect(newTrial({ ...data, classes: {} }, { table: "skills", id: "spark" }, 1)).toBeNull();
});

it("plays a spell too, and one that follows a hit asks nobody", async () => {
  const data = await gameWith({});
  const spells = {
    word: { classes: { adventurer: 1 }, cost: 0, effects: [{ do: "heal", to: "ally", dice: "1d4+3" }] },
    smite: { classes: { adventurer: 1 }, cost: 0, bonusAction: true, afterHit: "any", effects: [{ do: "damage", dice: "2d8" }] },
  };
  const [word, smite] = [{ table: "spells", id: "word" }, { table: "spells", id: "smite" }] as const;
  const trial = newTrial({ ...data, spells }, word, 7);
  if (!trial) throw new Error("no trial");
  expect(targetsOf(trial, word)).toEqual(["hero"]);
  expect(play(trial, actionOf(word, "hero")).changes).toMatchObject([{ what: "hp", who: "hero" }]);
  expect(targetsOf(trial, smite)).toBeNull();
});
