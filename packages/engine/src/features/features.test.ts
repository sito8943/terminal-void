import { describe, expect, it } from "vitest";
import { featureHere } from ".";
import { createCharacter } from "../character";
import { AREA_KEYS, ROOM_KEYS, ROOMS, type RoomKey } from "../data";
import { createGame, newGame } from "../game";
import { deserialize, serialize } from "../save";
import { xpToNextLevel } from "../stats";
import { step } from "../step";
import { d, never, seq, withHero } from "../test/helpers";
import type { Character, GameState } from "../types";
import { areaOf } from "../world";

const FORCE = { type: "force" } as const;
const DECIPHER = { type: "decipher" } as const;
const at = (room: RoomKey, over: Partial<Character> = {}): GameState => ({ ...withHero(over), room });
const keys = (r: { messages: { key: string }[] }) => r.messages.map((m) => m.key);

it("every area has one chest and one inscription", () => {
  for (const area of AREA_KEYS) {
    const features = ROOM_KEYS.filter((r) => areaOf(r) === area).flatMap((r) => ROOMS[r].feature ?? []);
    expect(features.sort()).toEqual(["chest", "inscription"]);
  }
});

describe("chest", () => {
  it("gold, once", () => {
    // 12 + 1 opens it, 10 → gold, 5d6 all ones + 10
    const r = step(at("heap_wastes"), FORCE, seq(d(12), d(10), 0, 0, 0, 0, 0));
    expect(keys(r)).toEqual(["chest.opened", "chest.gold"]);
    expect(r.state.character?.gold).toBe(15);
    expect(featureHere(r.state)).toBeNull();
    expect(keys(step(r.state, FORCE, never))).toEqual(["error.noChest"]);
  });

  it("or a potion", () => {
    const r = step(at("heap_wastes"), FORCE, seq(d(12), d(11)));
    expect(keys(r)).toEqual(["chest.opened", "chest.potion"]);
    expect(r.state.character?.inventory).toHaveLength(3);
  });

  it("a failure hurts and can be tried again", () => {
    const r = step(at("heap_wastes"), FORCE, seq(d(11), 0.99, 0.99));
    expect(r.messages[0]).toMatchObject({ key: "chest.fail", params: { damage: 8, dice: "2d4", roll: 11, bonus: 1, target: 13 } });
    expect(r.state.character?.hp).toBe(72);
    expect(featureHere(r.state)).toBe("chest");
  });

  it("never kills: needs more HP than it can cost", () => {
    expect(keys(step(at("heap_wastes", { hp: 8 }), FORCE, never))).toEqual(["error.tooHurt"]);
    expect(step(at("heap_wastes", { hp: 9 }), FORCE, seq(d(1), 0.99, 0.99)).state.character?.hp).toBe(1);
  });

  it("the warrior is best at it", () => {
    const warrior = createCharacter("Ada", "warrior");
    expect(keys(step(at("heap_wastes", warrior), FORCE, seq(d(7), d(11))))[0]).toBe("chest.opened");
  });
});

describe("inscription", () => {
  it("gives XP to those without magic, and can level them up", () => {
    const xp = Math.floor(xpToNextLevel(1) / 3);
    const r = step(at("cache_shrine"), DECIPHER, seq(d(12)));
    expect(keys(r)).toEqual(["inscription.read", "inscription.xp"]);
    expect(r.state.character?.xp).toBe(xp);
    const up = step(at("cache_shrine", { xp: xpToNextLevel(1) - 1 }), DECIPHER, seq(d(12)));
    expect(keys(up).at(-1)).toBe("battle.levelUp");
    expect(up.state.character?.level).toBe(2);
  });

  it("gives MP to the mage, who can come back when they need it", () => {
    const mage = createCharacter("Ada", "mage");
    const full = at("cache_shrine", mage);
    const refused = step(full, DECIPHER, never);
    expect(refused.state).toBe(full);
    expect(keys(refused)).toEqual(["inscription.manaFull"]);
    const r = step(at("cache_shrine", { ...mage, mp: 10 }), DECIPHER, seq(d(7), 0, 0, 0, 0));
    expect(r.state.character?.mp).toBe(14);
  });

  it("one try only", () => {
    const r = step(at("cache_shrine"), DECIPHER, seq(d(11)));
    expect(keys(r)).toEqual(["inscription.fail"]);
    expect(keys(step(r.state, DECIPHER, never))).toEqual(["error.noInscription"]);
  });
});

describe("used-up rooms", () => {
  it("nothing to try in the other rooms", () => {
    expect(keys(step(at("prompt_plaza"), FORCE, never))).toEqual(["error.noChest"]);
    expect(keys(step(at("heap_wastes"), DECIPHER, never))).toEqual(["error.noInscription"]);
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
