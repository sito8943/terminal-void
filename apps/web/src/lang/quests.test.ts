import { describe, expect, it } from "vitest";
import type { Message } from "@terminal-void/engine";
import { DEFAULT_SETTINGS } from "@/shared/lib/settings";
import { LOCALES } from "./index";
import type { Locale } from "./types";
import { formatMessage } from "./utils";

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
});
