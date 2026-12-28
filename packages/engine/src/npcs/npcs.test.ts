import { describe, expect, it } from "vitest";
import { createEngine } from "../engine";
import { serialize } from "../save";
import type { GameState } from "../types";
import { never, seq, TERMINAL_VOID, withHero } from "../test/helpers";

const names = { human: { female: ["Ada", "Bea", "Cy"], any: ["Dan"] }, any: { any: ["Dan"] } };
const npcs = {
  clerk: { room: "prompt_plaza", race: "human", gender: "female" },
  guard: { room: "prompt_plaza" },
  monk: { room: "heap_wastes", gives: [{ do: "xp", share: 0.5 }] },
};
const game = createEngine({ ...TERMINAL_VOID, names, npcs } as typeof TERMINAL_VOID);
const at = (room: string, over: Partial<GameState> = {}): GameState => ({ ...withHero(), room, ...over });
const keys = (r: { messages: { key: string }[] }) => r.messages.map((m) => m.key);

describe("npcsIn", () => {
  it("lists the ones in a room, in the file's order", () => {
    expect(game.npcsIn("prompt_plaza")).toEqual(["clerk", "guard"]);
    expect(game.npcsIn("heap_wastes")).toEqual(["monk"]);
    expect(game.npcsIn("core_dump")).toEqual([]);
  });
  it("a game without NPCs has none", () => {
    expect(createEngine(TERMINAL_VOID).npcsIn("prompt_plaza")).toEqual([]);
  });
});

describe("talk", () => {
  it("says a line, picked by a roll", () => {
    const start = at("prompt_plaza");
    const r = game.step(start, { type: "talk", npc: "clerk" }, seq(0.5));
    expect(r.messages).toEqual([{ key: "npc.talk", params: { npc: { ref: "npc", id: "clerk" }, roll: 500000 }, tone: "info" }]);
    expect(r.state).toBe(start);
  });

  it("only in the NPC's room, and only a real NPC", () => {
    const start = at("heap_wastes");
    expect(keys(game.step(start, { type: "talk", npc: "clerk" }, never))).toEqual(["error.noNpc"]);
    expect(keys(game.step(start, { type: "talk", npc: "nobody" }, never))).toEqual(["error.noNpc"]);
  });

  it("not while fighting", () => {
    const r = game.step({ ...at("prompt_plaza"), phase: { kind: "camp", turns: 0 } }, { type: "talk", npc: "clerk" }, never);
    expect(keys(r)).toEqual(["error.inCamp"]);
  });

  it("gives once, the first time", () => {
    const first = game.step(at("heap_wastes"), { type: "talk", npc: "monk" }, seq(0));
    expect(keys(first)).toEqual(["npc.talk", "feature.xp"]);
    expect(first.messages[1]?.params).toMatchObject({ feature: { ref: "npc", id: "monk" } });
    expect(first.state.character?.xp).toBeGreaterThan(0);
    expect(first.state.given).toEqual(["monk"]);
    const again = game.step(first.state, { type: "talk", npc: "monk" }, seq(0));
    expect(keys(again)).toEqual(["npc.talk"]);
    expect(again.state.character?.xp).toBe(first.state.character?.xp);
  });
});

describe("saves", () => {
  it("keep who already gave; old saves have none; unknown ids are dropped", () => {
    const state = at("heap_wastes", { given: ["monk"] });
    expect(game.deserialize(serialize(state))?.given).toEqual(["monk"]);
    const save = JSON.parse(serialize(state));
    expect(game.deserialize(JSON.stringify({ ...save, given: undefined }))?.given).toBeUndefined();
    expect(game.deserialize(JSON.stringify({ ...save, given: ["monk", "ghost", 4, "monk"] }))?.given).toEqual(["monk"]);
  });
});

describe("npcName", () => {
  it("is the same every time, from the dictionary", () => {
    const name = game.npcName("clerk");
    expect(["Ada", "Bea", "Cy", "Dan"]).toContain(name);
    expect(Array.from({ length: 5 }, () => game.npcName("clerk"))).toEqual(Array(5).fill(name));
  });
  it("falls back to names for anyone, and is undefined for unknown NPCs", () => {
    expect(game.npcName("guard")).toBe("Dan");
    expect(game.npcName("ghost")).toBeUndefined();
    expect(createEngine(TERMINAL_VOID).npcName("clerk")).toBeUndefined();
  });
});
