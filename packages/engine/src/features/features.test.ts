import { describe, expect, it } from "vitest";
import { serialize } from "../save";
import { AREA_KEYS, ROOMS, ROOM_KEYS, type RoomKey, areaOf, createCharacter, createGame, d, deserialize, featureChecks, featureHere, never, newGame, seq, step, withHero, xpToNextLevel } from "../test/helpers";
import type { Character, GameState } from "../types";

const TRY = { type: "tryFeature" } as const;
const at = (room: RoomKey, over: Partial<Character> = {}): GameState => ({ ...withHero(over), room });
const keys = (r: { messages: { key: string }[] }) => r.messages.map((m) => m.key);

it("every area has one chest and one inscription", () => {
  for (const area of AREA_KEYS) {
    const features = ROOM_KEYS.filter((r) => areaOf(r) === area).flatMap((r) => ROOMS[r].feature ?? []);
    expect(features.toSorted()).toEqual(["chest", "inscription"]);
  }
});

describe("chest", () => {
  it("gold, once", () => {
    // The hunter's STR 10 adds nothing: 13 opens it; 10 → gold, 5d6 all ones + 10
    const r = step(at("heap_wastes"), TRY, seq(d(13), d(10), 0, 0, 0, 0, 0));
    expect(keys(r)).toEqual(["feature.success", "feature.gold"]);
    expect(r.state.character?.gold).toBe(15);
    expect(featureHere(r.state)).toBeNull();
    expect(keys(step(r.state, TRY, never))).toEqual(["error.noFeature"]);
  });

  it("or a potion", () => {
    const r = step(at("heap_wastes"), TRY, seq(d(13), d(11)));
    expect(keys(r)).toEqual(["feature.success", "feature.item"]);
    expect(r.state.character?.inventory).toHaveLength(3);
  });

  it("a failure hurts and can be tried again", () => {
    const r = step(at("heap_wastes"), TRY, seq(d(11), 0.99));
    expect(r.messages[0]).toMatchObject({ key: "feature.hurt", params: { damage: 4, dice: "1d4", roll: 11, bonus: 0, target: 13 } });
    expect(r.state.character?.hp).toBe(8);
    expect(featureHere(r.state)).toBe("chest");
  });

  it("never kills: needs more HP than it can cost", () => {
    expect(keys(step(at("heap_wastes", { hp: 4 }), TRY, never))).toEqual(["error.tooHurt"]);
    expect(step(at("heap_wastes", { hp: 5 }), TRY, seq(d(1), 0.99)).state.character?.hp).toBe(1);
  });

  it("the warrior is best at forcing it", () => {
    const warrior = createCharacter("Ada", "warrior");
    expect(keys(step(at("heap_wastes", warrior), TRY, seq(d(7), d(11))))[0]).toBe("feature.success");
  });

  it("or its lock is picked, with DEX: the rogue is best at it", () => {
    expect(featureChecks("chest")).toEqual(["force", "pick"]);
    const rogue = createCharacter("Ada", "rogue");
    const PICK = { type: "tryFeature", check: "pick" } as const;
    // DEX 16 (+3) and twice the proficiency (+4): 6 opens it
    const r = step(at("heap_wastes", rogue), PICK, seq(d(6), d(11)));
    expect(r.messages[0]).toMatchObject({ key: "feature.success", params: { roll: 6, bonus: 7, target: 13 } });
    // Forcing it, the rogue only has STR
    expect(keys(step(at("heap_wastes", rogue), TRY, seq(d(6), 0.99)))[0]).toBe("feature.hurt");
  });

  it("only with its own checks", () => {
    const start = at("heap_wastes");
    const r = step(start, { type: "tryFeature", check: "spot" }, never);
    expect(keys(r)).toEqual(["error.noFeature"]);
    expect(r.state).toBe(start);
  });
});

describe("inscription", () => {
  it("gives XP to those without magic, and can level them up", () => {
    const xp = Math.floor(xpToNextLevel(1) / 3);
    const r = step(at("cache_shrine"), TRY, seq(d(13)));
    expect(keys(r)).toEqual(["feature.success", "feature.xp"]);
    expect(r.state.character?.xp).toBe(xp);
    const up = step(at("cache_shrine", { xp: xpToNextLevel(1) - 1 }), TRY, seq(d(13)));
    expect(keys(up).at(-1)).toBe("battle.levelUp");
    expect(up.state.character?.level).toBe(2);
  });

  it("gives MP to the mage, who can come back when they need it", () => {
    const mage = createCharacter("Ada", "mage");
    const full = at("cache_shrine", mage);
    const refused = step(full, TRY, never);
    expect(refused.state).toBe(full);
    expect(keys(refused)).toEqual(["feature.manaFull"]);
    const r = step(at("cache_shrine", { ...mage, mp: 1 }), TRY, seq(d(7), 0));
    expect(r.state.character?.mp).toBe(2);
  });

  it("one try only", () => {
    const r = step(at("cache_shrine"), TRY, seq(d(11)));
    expect(keys(r)).toEqual(["feature.fail"]);
    expect(keys(step(r.state, TRY, never))).toEqual(["error.noFeature"]);
  });
});

describe("used-up rooms", () => {
  it("nothing to try in the other rooms", () => {
    expect(keys(step(at("prompt_plaza"), TRY, never))).toEqual(["error.noFeature"]);
    expect(keys(step({ ...at("heap_wastes"), searched: ["heap_wastes"] }, TRY, never))).toEqual(["error.noFeature"]);
  });

  it("are saved; older saves have none, and unknown rooms are dropped", () => {
    const state: GameState = { ...at("heap_wastes"), searched: ["heap_wastes", "core_dump"] };
    expect(deserialize(serialize(state))?.searched).toEqual(["heap_wastes", "core_dump"]);
    const save = JSON.parse(serialize(state));
    expect(deserialize(JSON.stringify({ ...save, searched: undefined }))?.searched).toEqual([]);
    expect(deserialize(JSON.stringify({ ...save, searched: ["moon_base", "core_dump", "core_dump", 3] }))?.searched).toEqual(["core_dump"]);
  });

  it("start over with a new hero", () => {
    expect(newGame({ ...createGame(), searched: ["heap_wastes"] }, "Ada", "mage").state.searched).toEqual([]);
  });
});
