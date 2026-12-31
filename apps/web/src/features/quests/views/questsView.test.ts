import { describe, expect, it } from "vitest";
import type { GameData, GameState } from "@terminal-void/engine";
import { LOCALES, type Locale } from "@/lang";
import { createCharacter, createGame } from "@/shared/lib/engine";
import { GAME } from "@/shared/lib/game";
import { questsOption } from "./questsOption";
import { questsView } from "./questsView";

const data: GameData = {
  ...GAME,
  npcs: { chief: { room: "prompt_plaza", quests: ["patrol", "cleanup"] } },
  quests: {
    patrol: { objectives: [{ talk: "chief" }], deliver: true },
    cleanup: { objectives: [{ go: "prompt_plaza" }, { defeat: "goblin", count: 3 }, { defeat: "goblin" }], inOrder: true },
  },
};
const t: Locale = {
  ...LOCALES.en,
  content: {
    ...LOCALES.en.content,
    npcs: { chief: { name: "Mara" } },
    quests: { patrol: { name: "Patrol", offer: [], objectives: ["Report in"] }, cleanup: { name: "Cleanup", description: "Too many goblins.", offer: [] } },
  },
};
const state = (over: Partial<GameState>): GameState => ({ ...createGame(), character: createCharacter("Ada", "warrior"), ...over });

describe("questsView", () => {
  it("says so when there is nothing yet", () => {
    expect(questsView(t, state({}), data).lines).toEqual(["You have no quests yet."]);
  });

  it("each active quest with its giver and objectives: met, open or waiting, and the kills", () => {
    const [text] = questsView(t, state({ quests: { cleanup: { met: [true, false, false], kills: [0, 2, 0] } } }), data).lines;
    expect(text?.split("\n")).toEqual([
      "Cleanup",
      "  Too many goblins.",
      "  From Mara (Prompt Plaza)",
      "  ✓ Go to Prompt Plaza",
      "  ○ Defeat Goblin ×3 (2/3)",
      "  · Defeat Goblin",
    ]);
  });

  it("says where to hand in a ready one, keeps the game's own label, and lists the completed ones", () => {
    const view = questsView(t, state({ quests: { patrol: { met: [true], kills: [0] } }, questsDone: ["cleanup"] }), data);
    expect(view.lines).toEqual(["Patrol\n  From Mara (Prompt Plaza)\n  ✓ Report in\n  Ready to hand in to Mara.", "Completed:\n  ✓ Cleanup"]);
  });

  it("labels the objectives in Spanish too", () => {
    const [text] = questsView(LOCALES.es, state({ quests: { cleanup: { met: [false, false, false], kills: [0, 0, 0] } } }), data).lines;
    expect(text).toContain("Ve a ");
    expect(text).toContain("Derrota a ");
  });

  it("is only offered in a game with quests", () => {
    expect(questsOption(t, data).map((o) => o.label)).toEqual(["Quests"]);
    expect(questsOption(t, { ...data, quests: {} })).toEqual([]);
  });
});
