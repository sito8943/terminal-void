import { describe, expect, it } from "vitest";
import { LOCALES } from "./index";
import type { Locale } from "./types";
import { formatMessage } from "./utils";
import { DEFAULT_SETTINGS } from "@/shared/lib/settings";

const speaker = (t: Locale, npcs: NonNullable<Locale["content"]["npcs"]>): Locale => ({ ...t, content: { ...t.content, npcs } });
const talk = (roll: number) => ({ key: "npc.talk" as const, params: { npc: { ref: "npc" as const, id: "clerk" }, roll }, tone: "info" as const });
const say = (t: Locale, roll: number) => formatMessage(t, talk(roll), DEFAULT_SETTINGS.dice);

describe("npc.talk", () => {
  const en = speaker(LOCALES.en, { clerk: { name: "Mara", lines: ["Hello.", "Mind the dark."] } });
  const es = speaker(LOCALES.es, { clerk: { name: "Mara", lines: ["Hola."] } });

  it("says one of its lines, picked by the roll", () => {
    expect(say(en, 0)).toBe("Mara: “Hello.”");
    expect(say(en, 999999)).toBe("Mara: “Mind the dark.”");
    expect(say(es, 7)).toBe("Mara: “Hola.”");
  });

  it("with no lines it has nothing to say; with no name it shows its id", () => {
    expect(say(speaker(LOCALES.en, { clerk: { name: "Mara" } }), 1)).toBe("Mara has nothing to say.");
    expect(say(speaker(LOCALES.es, { clerk: { name: "Mara" } }), 1)).toBe("Mara no tiene nada que decir.");
    expect(say(LOCALES.en, 1)).toBe("clerk has nothing to say.");
  });

  it("what it gives is said with its name, in the app's words", () => {
    const xp = { key: "feature.xp" as const, params: { feature: { ref: "npc" as const, id: "clerk" }, xp: 12 }, tone: "good" as const };
    expect(formatMessage(en, xp, DEFAULT_SETTINGS.dice)).toBe("Mara teaches you something: +12 XP.");
    expect(formatMessage(es, xp, DEFAULT_SETTINGS.dice)).toBe("Mara te enseña algo: +12 XP.");
  });
});
