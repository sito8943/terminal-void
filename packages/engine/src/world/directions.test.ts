import { describe, expect, it } from "vitest";
import { createEngine } from "../engine";
import { TERMINAL_VOID } from "../test/terminalVoid";

const [from, room] = Object.entries(TERMINAL_VOID.rooms)[0]!;
const to = room.exits[0]!;
const engine = createEngine({ ...TERMINAL_VOID, rooms: { ...TERMINAL_VOID.rooms, [from]: { ...room, directions: { [to]: "forward", nowhere: "up" } } } });

describe("directionOf", () => {
  it("says the way an exit goes, seen from its room", () => {
    expect(engine.directionOf(from, to)).toBe("forward");
  });

  it("is undefined without one, the way back, and for what is not an exit", () => {
    expect(engine.directionOf(to, from)).toBeUndefined();
    expect(engine.directionOf(from, "nowhere")).toBeUndefined();
    expect(engine.directionOf(from, "constructor")).toBeUndefined();
    expect(createEngine(TERMINAL_VOID).directionOf(from, to)).toBeUndefined();
  });
});
