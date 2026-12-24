import { describe, expect, it } from "vitest";
import { LOCALES } from "@/lang";
import { sessionView } from "@/features/session";
import { DEFAULT_SETTINGS } from "@/shared/lib/settings";
import { newPlay, play } from "./play";
import { otherGame, parsePlay } from "./utils";

const START = ["new", "human", "female", "warrior", "Ada"];
const WALK = ["walk", "1", "1", "1", "1", "1"];

describe("terminal play", () => {
  it("prints what happened and the screen with numbered options", () => {
    const { output } = play(newPlay(1, "en"), START);
    expect(output).toContain("> ");
    expect(output).toMatch(/\n\[ .+ \]\n/);
    expect(output).toMatch(/\n  1\. Walk/);
  });

  it("one command at a time or all at once: same game", () => {
    const together = play(newPlay(7, "en"), [...START, ...WALK]).state;
    const apart = [...START, ...WALK].reduce((s, c) => parsePlay(JSON.stringify(play(s, [c]).state))!, newPlay(7, "en"));
    expect(apart).toEqual(together);
    expect(together.draws).toBeGreaterThan(0);
  });

  it("exit leaves from any screen, keeps the game and ignores what comes after", () => {
    const { state } = play(newPlay(7, "es"), ["nueva", "humano", "femenino", "guerrera", "Ada"]);
    expect(play(state, []).output).toMatch(/\n  0\. Salir$/);
    for (const word of ["0", "exit", " Salir ", "quit"]) {
      expect(play(state, [word, "1"])).toEqual({ state, output: LOCALES.es.ui.terminal.goodbye, exit: true });
    }
    expect(play(state, ["1"]).exit).toBe(false);
  });

  it("the web shows no exit", () => {
    const { session } = newPlay(1, "en");
    expect(sessionView({ t: LOCALES.en, dice: DEFAULT_SETTINGS.dice }, session).options.map((o) => o.label)).not.toContain("Exit");
  });

  it("rejects files that aren't a game", () => {
    for (const text of ["", "{", "null", "{}", '{"seed":1}']) expect(parsePlay(text)).toBeNull();
  });

  it("knows whose a kept game is; the ones from before games were marked are the first one's", () => {
    const state = newPlay(1, "en");
    expect(otherGame(state)).toBeNull();
    expect(otherGame(state, "some-other")).toBe("terminal-void");
    expect(otherGame({ ...state, game: undefined })).toBeNull();
    expect(otherGame({ ...state, game: undefined }, "some-other")).toBe("terminal-void");
  });
});
