import { describe, expect, it } from "vitest";
import { memoryFolder } from "./folder";
import { upgradeGame, upgradeMove } from "./upgrade";

const effectsNow = (...effects: Record<string, unknown>[]) => upgradeMove("skills", { cost: "bonus", target: "self", effects }).effects;
const spellNow = (fields: Record<string, unknown>) => upgradeMove("spells", { cost: 2, ...fields });

describe("an old skill", () => {
  it("says each effect with the 12 kinds, and who it is for in each one", () => {
    expect(upgradeMove("skills", { class: "rogue", level: 2, target: "enemy", cost: "bonus", effects: [{ do: "conceal", check: "sneak" }] })).toEqual({ classes: { rogue: 2 }, cost: "bonus", effects: [{ do: "hide", check: "sneak" }] });
    expect(effectsNow({ do: "extraDamage", dice: "1d6", when: "advantage", oncePerTurn: true })).toEqual([{ do: "damage", when: "hit", if: "advantage", dice: "1d6", oncePerTurn: true }]);
    expect(effectsNow({ do: "shove", condition: "prone", stat: "str", saves: ["str", "dex"] }, { do: "shove", condition: "prone", stat: "str", saves: ["dex"] })).toEqual([
      { do: "condition", condition: "prone", save: ["str", "dex"], dcStat: "str" },
      { do: "condition", condition: "prone", save: "dex", dcStat: "str" },
    ]);
    expect(effectsNow({ do: "healOnKill", hp: 3, perLevel: 1 }, { do: "critFrom", roll: 19 }, { do: "attacks", count: 2 })).toEqual([
      { do: "heal", when: "kill", dice: "1d1+2", perLevel: 1 },
      { do: "roll", when: "always", critFrom: 19 },
      { do: "moreAttacks", when: "always", perAction: 2 },
    ]);
  });
});

describe("an old spell", () => {
  it("does in its effects what its fields said", () => {
    expect(spellNow({ target: "enemies", maxTargets: 2, roll: "dex", power: "3d6", damageType: "fire", onSave: "none" })).toEqual({ cost: 2, effects: [{ do: "damage", to: "enemies", dice: "3d6", damageType: "fire", save: "dex", onSave: "none", maxTargets: 2 }] });
    expect(spellNow({ target: "enemy", roll: "attack", power: "3d6", hits: 2, drain: 0.5 }).effects).toEqual([{ do: "damage", dice: "3d6", roll: "attack", hits: 2 }, { do: "heal", when: "hit", share: 0.5 }]);
    expect(spellNow({ target: "enemy", roll: "wis", status: "asleep" }).effects).toEqual([{ do: "condition", condition: "asleep", save: "wis" }]);
    expect(spellNow({ target: "self", roll: "none", reaction: true, shield: { ac: 5 } })).toEqual({ cost: 2, reaction: true, effects: [{ do: "armor", when: "hurt", ac: 5 }] });
    expect(spellNow({ target: "self", roll: "none", heals: "2d8", addsStat: true }).effects).toEqual([{ do: "heal", to: "ally", dice: "2d8", stat: "main" }]);
  });
});

describe("a game", () => {
  const old = {
    "data/skills.json": `{
  "aim": { "target": "self", "cost": "bonus", "effects": [{ "do": "aim" }] },

  "grit":   { "cost": "bonus", "effects": [{ "do": "heal", "dice": "1d6" }] }
}
`,
    "data/spells.json": `{\n  "bolt": { "target": "enemy", "cost": 0, "roll": "attack", "power": "1d8" }\n}\n`,
  };

  it("changes only the rows that are old, as they were laid out, and only once", async () => {
    const folder = memoryFolder(old);
    expect(await upgradeGame(folder)).toEqual([{ file: "data/skills.json", ids: ["aim"] }, { file: "data/spells.json", ids: ["bolt"] }]);
    expect(folder.contents.get("data/skills.json")).toBe(old["data/skills.json"].replace(`"target": "self", `, "").replace(`{ "do": "aim" }`, `{ "do": "roll", "gives": "advantage" }`));
    expect(folder.contents.get("data/spells.json")).toBe(`{\n  "bolt": { "cost": 0, "effects": [{ "do": "damage", "dice": "1d8", "roll": "attack" }] }\n}\n`);
    expect(await upgradeGame(folder)).toEqual([]);
  });

  it("can only say what it would change", async () => {
    const folder = memoryFolder(old);
    expect(await upgradeGame(folder, { dryRun: true })).toHaveLength(2);
    expect(Object.fromEntries(folder.contents)).toEqual(old);
  });
});
