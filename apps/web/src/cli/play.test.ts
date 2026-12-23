import { describe, expect, it } from "vitest";
import { newPlay, play } from "./play";
import { parsePlay } from "./utils";

const START = ["new", "Ada", "warrior"];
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

  it("rejects files that aren't a game", () => {
    for (const text of ["", "{", "null", "{}", '{"seed":1}']) expect(parsePlay(text)).toBeNull();
  });
});
