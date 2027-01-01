import { describe, expect, it, vi } from "vitest";
import type { Message } from "@terminal-void/engine";
import { DEFAULT_SETTINGS } from "@/shared/lib/settings";
import { LOCALES } from "./index";
import type { Locale } from "./types";
import { formatMessage } from "./utils";

// The game has no quests: one to name objectives of.
vi.mock("@/shared/lib/game", async (original) => {
  const actual = await original<typeof import("@/shared/lib/game")>();
  return { ...actual, GAME: { ...actual.GAME, quests: { patrol: { objectives: [{ go: "prompt_plaza" }, { talk: "chief" }] } } } };
});

const t: Locale = {
  ...LOCALES.en,
  content: {
    ...LOCALES.en.content,
    npcs: { chief: { name: "Mara" } },
    quests: { patrol: { name: "Patrol", offer: ["Listen.", "Walk the wall?"], done: "Well done.", talk: { chief: "All quiet?" } } },
  },
};
const quest = { ref: "quest" as const, id: "patrol" };
const npc = { ref: "npc" as const, id: "chief" };
const said = (key: Message["key"], params: object) => formatMessage(t, { key, params, tone: "info" } as Message, DEFAULT_SETTINGS.dice);

describe("quest lines", () => {
  it("an offer is every line of the giver, one under the other", () => {
    expect(said("quest.offer", { npc, quest })).toBe("Mara: “Listen.”\nMara: “Walk the wall?”");
  });

  it("an objective of talking has its line, and the end has the game's words first", () => {
    expect(said("quest.talk", { npc, quest })).toBe("Mara: “All quiet?”");
    expect(said("quest.done", { quest })).toBe("Well done.\nQuest completed: Patrol.");
  });

  it("says what to do next: the one objective or all that are open, and where to hand it in", () => {
    const room = { ref: "room" as const, id: "prompt_plaza" };
    const game = { ...t, content: { ...t.content, quests: { patrol: { name: "Patrol", offer: [], objectives: ["Walk the wall", "Count the towers"] } } } };
    const line = (key: Message["key"], params: object) => formatMessage(game, { key, params, tone: "info" } as Message, DEFAULT_SETTINGS.dice);
    expect(line("quest.next", { quest, indexes: [1] })).toBe("Next objective: Count the towers.");
    expect(line("quest.next", { quest, indexes: [0, 1] })).toBe("Still to do: Walk the wall, Count the towers.");
    expect(line("quest.ready", { quest, npc, room })).toBe("Next: go back to Mara in Prompt Plaza to hand in Patrol.");
  });
});
