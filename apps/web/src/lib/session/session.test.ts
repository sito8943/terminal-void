import { describe, expect, it } from "vitest";
import { createRng } from "@terminal-void/engine";
import { createGame } from "../engine";
import { LOCALES } from "../../lang";
import { DEFAULT_SETTINGS, type Preferences } from "../settings";
import { sessionView, submitText } from "./session";
import type { Session, Turn } from "./types";
import { createSession } from "./utils";

const ctx = { t: LOCALES.en, dice: DEFAULT_SETTINGS.dice, rng: createRng(1) };
const type = (session: Session, ...inputs: string[]): Turn =>
  inputs.reduce<Turn>((turn, text) => submitText(ctx, turn.session, text), { session, entries: [], save: false });

describe("session", () => {
  it("creates a hero from typed text and asks to save", () => {
    const turn = type(createSession(createGame()), "new", "Ada", "dwarf", "warrior");
    expect(turn.session).toMatchObject({ screen: "menu", game: { character: { name: "Ada", race: "dwarf", hp: 13, stats: { id: "warrior" } } } });
    expect(turn.save).toBe(true);
    expect(turn.entries[0]).toMatchObject({ type: "echo" });
  });

  it("asks for the race, says what it adds, and the classes already count it", () => {
    const race = type(createSession(createGame()), "new", "Ada").session;
    expect(sessionView(ctx, race).options.map((o) => [o.label, o.detail])).toEqual([
      ["Human", "No bonus"],
      ["Dwarf", "+1 HP per level"],
      ["Elf", "+2 to initiative"],
      ["Orc", "+1 to weapon attack rolls"],
    ]);
    const labels = (name: string) => sessionView(ctx, type(race, name).session).options.map((o) => o.label);
    expect(labels("human")[0]).toMatch(/Warrior +HP 12 /);
    expect(labels("dwarf")[0]).toMatch(/Warrior +HP 13 /);
  });

  it("a hero kept without a race reads as human", () => {
    const { session } = type(createSession(createGame()), "new", "Ada", "human", "mage");
    const { race: _, ...character } = session.game.character!;
    expect(sessionView(ctx, { ...session, screen: "character", game: { ...session.game, character } }).lines).toContain("Race: Human");
  });

  it("an unknown command or a bad name changes nothing and says why", () => {
    const start = createSession(createGame());
    const unknown = type(start, "dance");
    expect(unknown.session).toBe(start);
    expect(unknown.entries).toMatchObject([{ text: "> dance" }, { key: "invalidChoice" }]);
    const naming = type(start, "new").session;
    expect(type(naming, " ").session).toBe(naming);
    expect(sessionView(ctx, naming).prompt).toBe("name");
  });

  it("settings open from the title, only where there are any, and a change leaves no trace in the history", () => {
    const preferences: Preferences = { ...DEFAULT_SETTINGS, lang: "en", sound: true, volume: { sfx: 100, ui: 100 }, reducedMotion: false };
    const start = createSession(createGame());
    expect(sessionView(ctx, start).options.map((o) => o.label)).not.toContain("Settings");
    const { session } = submitText({ ...ctx, preferences }, start, "settings");
    expect(session.screen).toBe("settings");
    const turn = submitText({ ...ctx, preferences }, session, "sound");
    expect(turn).toEqual({ session, entries: [], save: false, setting: { key: "sound", value: false } });
  });

  it("asks before replacing a hero", () => {
    const { session } = type(createSession(createGame()), "new", "Ada", "human", "mage");
    const asked = type({ ...session, screen: "title" }, "new");
    expect(asked.session.screen).toBe("confirmNew");
    expect(asked.save).toBe(false);
  });
});
