import { describe, expect, it } from "vitest";
import { serialize } from "../save";
import { createCharacter, createGame, deserialize, newGame, pathTo, seq, step, withHero } from "../test/helpers";

const NOTHING = 0.7; // d20 = 15: nothing happens
const START = ["edge_of_void", "prompt_plaza"];

describe("visited rooms", () => {
  it("grow when walking into a new one, once each", () => {
    const go = (state: ReturnType<typeof withHero>, to: string) => step(state, { type: "move", to }, seq(NOTHING)).state;
    const there = go(withHero(), "prompt_plaza");
    expect(there.visited).toEqual(START);
    expect(go(there, "edge_of_void").visited).toEqual(START);
    expect(go(there, "panic_throne").visited).toEqual(START); // no such exit
  });

  it("start over with a new hero", () => {
    expect(newGame({ ...createGame(), visited: START }, "Ada", "mage").state.visited).toEqual(["edge_of_void"]);
  });

  it("are kept in the save, without unknown rooms, and always with the current one", () => {
    const state = { ...withHero(), room: "bios_hall", visited: [...START, "bios_hall"] };
    expect(deserialize(serialize(state))?.visited).toEqual(state.visited);
    const save = JSON.parse(serialize(state));
    expect(deserialize(JSON.stringify({ ...save, visited: ["moon_base", "prompt_plaza", 3, "prompt_plaza"] }))?.visited).toEqual(["prompt_plaza", "bios_hall"]);
  });

  it("older saves get the way to the rooms the hero left a trace in", () => {
    const old = (over: object) => {
      const { visited: _, ...save } = JSON.parse(serialize({ ...withHero(), ...over }));
      return deserialize(JSON.stringify(save))?.visited;
    };
    expect(old({})).toEqual(["edge_of_void"]);
    expect(old({ room: "bios_hall" })).toEqual([...START, "bios_hall"]);
    expect(old({ respawn: "link_rot_marsh", searched: ["echo_server"] })).toEqual(pathTo("echo_server"));
    expect(old({ character: { ...createCharacter("Ada", "mage"), defeatedEnemies: ["wight"] } })).toEqual(pathTo("panic_throne"));
  });

  it("the way to a room is the shortest one", () => {
    expect(pathTo("edge_of_void")).toEqual(["edge_of_void"]);
    expect(pathTo("stack_ruins")).toEqual([...START, "bios_hall", "stack_ruins"]);
    expect(pathTo("panic_throne")).not.toContain("echo_server");
  });
});
