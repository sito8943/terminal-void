import { describe, expect, it } from "vitest";
import { createGame, createRng } from "@terminal-void/engine";
import { LOCALES } from "../../lang";
import { DEFAULT_SETTINGS } from "../settings";
import { sessionView, submitText } from "./session";
import type { Session, Turn } from "./types";
import { createSession } from "./utils";

const ctx = { t: LOCALES.en, dice: DEFAULT_SETTINGS.dice, rng: createRng(1) };
const type = (session: Session, ...inputs: string[]): Turn =>
  inputs.reduce<Turn>((turn, text) => submitText(ctx, turn.session, text), { session, entries: [], save: false });

describe("session", () => {
  it("creates a hero from typed text and asks to save", () => {
    const turn = type(createSession(createGame()), "new", "Ada", "warrior");
    expect(turn.session).toMatchObject({ screen: "menu", game: { character: { name: "Ada", stats: { id: "warrior" } } } });
    expect(turn.save).toBe(true);
    expect(turn.entries[0]).toMatchObject({ type: "echo" });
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

  it("asks before replacing a hero", () => {
    const { session } = type(createSession(createGame()), "new", "Ada", "mage");
    const asked = type({ ...session, screen: "title" }, "new");
    expect(asked.session.screen).toBe("confirmNew");
    expect(asked.save).toBe(false);
  });
});
