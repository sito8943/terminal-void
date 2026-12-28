import { describe, expect, it } from "vitest";
import { createCharacter, createEnemy } from "../character";
import type { GameData } from "../game-data";
import { TERMINAL_VOID } from "../test/terminalVoid";
import type { Defenses } from "../types";
import { defend } from "./defenses";

/** Terminal Void with a goblin, its type and a race of these defenses. */
function withDefenses(goblin: Defenses, humanoid: Defenses = {}, races: GameData["races"] = TERMINAL_VOID.races): GameData {
  const { goblin: plain, ...enemies } = TERMINAL_VOID.enemies;
  return { ...TERMINAL_VOID, enemies: { ...enemies, goblin: { ...plain!, ...goblin } }, enemyTypes: { ...TERMINAL_VOID.enemyTypes, humanoid: { ...humanoid } }, races };
}
/** The game with dark in a Magical group. */
const grouped = (game: GameData): GameData => ({ ...game, damageTypes: { ...game.damageTypes, magical: {}, dark: { of: "magical" } } });
const hit = (game: GameData, damage: number) => defend(game, createEnemy(game, "goblin"), damage, "dark");

describe("how much weak and resists change a damage type", () => {
  it("a list uses the game's rule; a table, its own percent", () => {
    expect(hit(withDefenses({ resists: ["dark"] }), 10)).toEqual({ damage: 5, defended: "resists" });
    expect(hit(withDefenses({ resists: { dark: 20 } }), 10)).toEqual({ damage: 8, defended: "resists" });
    expect(hit(withDefenses({ weak: { dark: 50 } }), 10)).toEqual({ damage: 15, defended: "weak" });
    expect(hit(withDefenses({ resists: { fire: 20 } }), 10)).toEqual({ damage: 10 });
  });

  it("weak and resists multiply: the rule's still cancel out", () => {
    expect(hit(withDefenses({ weak: { dark: 50 }, resists: { dark: 20 } }), 10)).toEqual({ damage: 12, defended: "weak" });
    expect(hit(withDefenses({ weak: ["dark"], resists: ["dark"] }), 10)).toEqual({ damage: 10 });
    expect(hit(withDefenses({ weak: { dark: 25 }, resists: { dark: 20 } }), 10)).toEqual({ damage: 10 });
  });

  it("an enemy's own says over its type's", () => {
    expect(hit(withDefenses({ resists: { dark: 20 } }, { resists: ["dark"] }), 10)).toEqual({ damage: 8, defended: "resists" });
    expect(hit(withDefenses({}, { resists: { dark: 30 } }), 10)).toEqual({ damage: 7, defended: "resists" });
  });

  it("a subrace's percent over its race's list, which keeps the rule for the other types", () => {
    const game = withDefenses({}, {}, { elf: { id: "elf", resists: ["dark", "cold"] }, dark_elf: { id: "dark_elf", of: "elf", resists: { dark: 20 } } });
    const hero = createCharacter(game, "Ada", "warrior", "dark_elf");
    expect(defend(game, hero, 10, "dark")).toEqual({ damage: 8, defended: "resists" });
    expect(defend(game, hero, 10, "cold")).toEqual({ damage: 5, defended: "resists" });
  });

  it("a group covers its types; a type's own id says over its group's, wherever it is", () => {
    expect(hit(grouped(withDefenses({ resists: { magical: 30 } })), 10)).toEqual({ damage: 7, defended: "resists" });
    expect(hit(grouped(withDefenses({ resists: { magical: 30 } }, { resists: { dark: 50 } })), 10)).toEqual({ damage: 5, defended: "resists" });
    expect(hit(grouped(withDefenses({ immune: ["magical"] })), 10)).toEqual({ damage: 0, defended: "immune" });
    expect(hit(grouped(withDefenses({ absorbs: ["magical"] })), 10)).toEqual({ damage: -10, defended: "absorbs" });
    expect(hit(withDefenses({ resists: { magical: 30 } }), 10)).toEqual({ damage: 10 });
  });

  it("a type's own weak replaces its group's resists, and weak 0 is plain damage", () => {
    expect(hit(grouped(withDefenses({ weak: { dark: 150 }, resists: { magical: 35 } })), 10)).toEqual({ damage: 25, defended: "weak" });
    expect(hit(grouped(withDefenses({ weak: { dark: 0 }, resists: { magical: 35 } })), 10)).toEqual({ damage: 10 });
    expect(hit(grouped(withDefenses({ weak: { magical: 50 } }, { resists: { dark: 20 } })), 10)).toEqual({ damage: 8, defended: "resists" });
  });
});
