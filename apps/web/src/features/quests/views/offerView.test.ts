import { describe, expect, it } from "vitest";

import { LOCALES } from "@/lang";
import { matchCommand } from "@/shared/views/utils";
import { offerView } from "./offerView";
import { toldView } from "./toldView";

const decline = { kind: "action", action: { type: "declineQuest" } };

describe("offerView", () => {
  it("shows who speaks, what they say and the answers, which can be typed", () => {
    const words = { ...LOCALES.en, content: { ...LOCALES.en.content, npcs: { clerk: { name: "Mara" } }, quests: { rats: { name: "Rats", offer: ["One.", "Two."] } } } };
    const view = offerView(words, { npc: "clerk", quest: "rats" });
    expect(view.title).toBe("Mara");
    expect(view.speech).toEqual({ lines: ["One.", "Two."] });
    expect(view.options.map((o) => [o.label, o.icon])).toEqual([["Accept", "accept"], ["Not now", "decline"]]);
    expect(matchCommand(view, "accept")?.effect).toEqual({ kind: "action", action: { type: "acceptQuest" } });
    expect(matchCommand(view, "decline")?.effect).toEqual(decline);
    expect(matchCommand(view, "not now")?.effect).toEqual(decline);
    const es = offerView(LOCALES.es, { npc: "clerk", quest: "rats" });
    expect(matchCommand(es, "aceptar")?.label).toBe("Aceptar");
    expect(matchCommand(es, "rechazar")?.effect).toEqual(decline);
  });

  it("says the app's line without words of the game's", () => {
    expect(offerView(LOCALES.en, { npc: "clerk", quest: "rats" }).speech?.lines).toEqual([expect.stringMatching(/has a quest for you/)]);
  });

  it("one that started as it was told says so after the words, with only the way on", () => {
    const view = toldView(LOCALES.en, { npc: "clerk", quest: "oath" });
    expect(view.speech?.lines).toEqual([expect.stringMatching(/has a quest for you/), "New quest: oath."]);
    expect(view.options.map((o) => [o.label, o.effect.kind])).toEqual([["Continue", "heard"]]);
    expect(matchCommand(view, "continue")?.effect).toEqual({ kind: "heard" });
  });
});
