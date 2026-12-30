import type * as Engine from "@/shared/lib/engine";
import { expect, it, vi } from "vitest";
import { FULL_BUDGET, NO_EFFECTS, type BattlePhase, type Character } from "@terminal-void/engine";
import { LOCALES } from "@/lang";
import { createCharacter, createEnemy } from "@/shared/lib/engine";
import { battleView } from "./battleView";

// A skill with an effect for an ally and another for an enemy (D&D's Divine Spark), which this game doesn't have.
vi.mock("@/shared/lib/engine", async (original) => ({
  ...(await original<typeof Engine>()),
  skillAims: () => ({ ally: true, enemy: true }),
  skillError: (c: Character, _battle: BattlePhase, _key: string, target: number | "hero") => (target === "hero" && c.hp > 5 ? { key: "inventory.hpFull", params: {} } : null),
}));

const hero = createCharacter("Ada", "warrior");
const battle: BattlePhase = { kind: "battle", enemies: [createEnemy("orc")], order: ["hero", 0], budget: FULL_BUDGET, effects: NO_EFFECTS };
const viewFor = (hp: number) => battleView(LOCALES.en, { ...hero, hp }, battle, { kind: "skill", skill: "second_wind" });

it("asks between the hero and even a single enemy, and leaves out who it would do nothing for", () => {
  const { question, options } = viewFor(3);
  expect(question).toBe("Second Wind: on whom?");
  expect(options.slice(0, -1).map(({ effect }) => effect)).toEqual([
    { kind: "action", action: { type: "skill", skill: "second_wind", target: "hero" } },
    { kind: "action", action: { type: "skill", skill: "second_wind", target: 0 } },
  ]);
  expect(options[0]?.label).toBe("Ada  HP 3/12");
  expect(viewFor(12).options).toHaveLength(2);
});
