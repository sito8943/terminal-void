import { describe, expect, it } from "vitest";
import type { Message, MessageKey, MessageParams, Ref } from "@terminal-void/engine";
import { engineLine, feedbackLine } from "@/shared/lib/session";
import type { SoundKey } from "./types";
import { damageTyped, effectOf, enemyTag, haveArrived, readEffects, soundsToPlay } from "./utils";

const play = (...sounds: SoundKey[]) => soundsToPlay(sounds.map((sound) => ({ sound })));

const goblin: Ref = { ref: "enemy", id: "goblin", number: 2 };
const line = <K extends MessageKey>(key: K, params: Partial<MessageParams[K]>) => ({ key, params, tone: "info" }) as unknown as Message;

const spell = (id: string) => line("battle.spell.hit", { spell: { ref: "spell", id }, target: goblin, damage: 5 });

describe("effectOf", () => {
  it("a blow on an enemy hits its picture; one on the hero shakes the screen", () => {
    expect(effectOf(line("battle.hit", { target: goblin, damage: 6 }))).toEqual({
      sound: "hit",
      scene: { kind: "strike", target: goblin, critical: false, element: undefined },
    });
    expect(effectOf(line("battle.crit", { target: "Ada", damage: 9 }))).toEqual({ sound: "hurt", scene: { kind: "hurt", damage: 9 } });
  });

  it("only enemies step aside", () => {
    expect(effectOf(line("battle.miss", { target: goblin }))?.scene).toEqual({ kind: "dodge", target: goblin });
    expect(effectOf(line("battle.miss", { target: "Ada" }))).toEqual({ sound: "miss", scene: undefined });
  });

  it("getting MP back has its own sound; HP and both, the healing one", () => {
    for (const key of ["battle.potion.mp", "inventory.used.mp", "rest.mana", "rest.manaFull", "feature.mana"] as const) {
      expect(effectOf(line(key, {}))?.sound).toBe("mana");
    }
    expect(effectOf(line("battle.potion", {}))?.sound).toBe("heal");
    expect(effectOf(line("battle.potion.both", {}))?.sound).toBe("heal");
  });

  it("a spell takes its sound and color from its damage type", () => {
    expect(effectOf(spell("lightning_bolt"))?.sound).toBe("lightning");
    expect(effectOf(spell("firebolt"))?.sound).toBe("fire");
    expect(effectOf(spell("magic_missile"))?.sound).toBe("force");
  });

  it("nothing for plain text", () => {
    expect(effectOf(line("explore.nothing.2", {}))).toBeNull();
  });
});

describe("readEffects", () => {
  it("the damage of an area spell keeps its element, also in later lines", () => {
    const cast = engineLine(line("battle.spell.cast", { hero: "Ada", spell: { ref: "spell", id: "fireball" } }));
    const burst = engineLine(line("battle.spell.burst", { target: goblin, damage: 20 }));
    expect(readEffects([cast, burst]).effects[0]?.sound).toBe("fire");
    expect(readEffects([burst], readEffects([cast]).cast).effects[0]?.sound).toBe("fire");
  });

  it("saving the game has a sound", () => {
    expect(readEffects([feedbackLine("saved", {}, "good")]).effects).toEqual([{ sound: "save" }]);
  });

  it("ignores what the player types", () => {
    expect(readEffects([{ type: "echo", text: "> Attack" }]).effects).toEqual([]);
  });
});

it("enemies arrive with their own line", () => {
  const history = ["move.room", "boss.appears", "battle.order"].map((key, id) => ({ ...engineLine(line(key as MessageKey, {})), id }));
  expect(haveArrived(history, 0)).toBe(false);
  expect(haveArrived(history, 1)).toBe(true);
  expect(haveArrived(history.slice(0, 1), 0)).toBe(false);
});

it("damageTyped adds up the hits typed so far, per enemy", () => {
  const orc: Ref = { ref: "enemy", id: "orc" };
  const history = [
    line("battle.spell.hit", { target: goblin, damage: 5 }),
    line("battle.spell.hit", { target: goblin, damage: 4 }),
    line("battle.hit", { target: "Ada", damage: 3 }),
    line("battle.crit", { target: orc, damage: 9 }),
    line("battle.spell.hit", { target: goblin, damage: 4 }),
  ].map((message, id) => ({ ...engineLine(message), id }));
  expect(damageTyped(history, -1, 1)).toEqual(new Map([["goblin-2", 9]]));
  expect(damageTyped(history, 0, 4)).toEqual(new Map([["goblin-2", 8], ["orc-0", 9]]));
  expect(damageTyped(history, 4, 4).size).toBe(0);
});

it("soundsToPlay keeps the last three, once each", () => {
  const effects = (["hit", "miss", "hurt", "miss", "fall", "levelUp"] as const).map((sound) => ({ sound }));
  expect(soundsToPlay(effects)).toEqual(["miss", "fall", "levelUp"]);
});

it("soundsToPlay leaves out the minor sounds first, and keeps the order", () => {
  expect(play("hit", "hurt", "miss", "turn")).toEqual(["hit", "hurt", "miss"]);
  expect(play("alert", "fight", "hurt", "turn")).toEqual(["fight", "hurt", "turn"]);
});

it("enemyTag tells apart the enemies of a group", () => {
  expect([enemyTag(goblin), enemyTag({ id: "orc" })]).toEqual(["goblin-2", "orc-0"]);
});
