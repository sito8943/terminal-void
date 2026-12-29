import { describe, expect, it } from "vitest";
import { createEngine } from "../engine";
import type { GameData } from "../game-data";
import { d, heroOf, inBattle, keysOf, seq, TERMINAL_VOID } from "../test/helpers";
import type { BattlePhase, Enemy, GameState, Skill } from "../types";

/** Terminal Void with D&D's Graze for its warrior, and nothing else of it. */
const graze: Skill = { id: "graze", classes: { warrior: 1 }, target: "self", cost: "passive", effects: [{ do: "missDamage", stat: "str" }] };
const GAME: GameData = { ...TERMINAL_VOID, skills: { graze }, stats: { str: {} } , damageTypes: { slashing: {} } };
const { step } = createEngine(GAME);
const ATTACK = { type: "attack" } as const;

/** The warrior, with this STR, against an ogre at 20 HP. */
function facing(str: number, over: Partial<Enemy> = {}): GameState {
  const warrior = heroOf("warrior", 1);
  const hero = { ...warrior, stats: { ...warrior.stats, stats: { str } }, weapon: { ...warrior.weapon, damageType: "slashing" } };
  const s = inBattle("ogre", hero);
  const phase = s.phase as BattlePhase;
  return { ...s, phase: { ...phase, enemies: phase.enemies.map((e) => ({ ...e, hp: 20, ...over })) } };
}
const hpAfter = (s: GameState) => (s.phase as BattlePhase).enemies[0]?.hp;

describe("missDamage (Graze)", () => {
  it("a miss still does the modifier of the stat, even on a 1", () => {
    const r = step(facing(16), ATTACK, seq(d(1), d(1)));
    expect(r.messages.slice(0, 2)).toMatchObject([{ key: "battle.miss" }, { key: "battle.skill.graze", params: { skill: { ref: "skill", id: "graze" }, hero: "Ada", damage: 3 } }]);
    expect(hpAfter(r.state)).toBe(17);
  });

  it("nothing with a score that adds nothing, nor on a hit", () => {
    expect(keysOf(step(facing(10), ATTACK, seq(d(1), d(1))))).not.toContain("battle.skill.graze");
    expect(keysOf(step(facing(16), ATTACK, seq(d(19), 0, 0, d(1))))).not.toContain("battle.skill.graze");
  });

  it("is of the weapon's type, and can finish an enemy", () => {
    const resisted = step(facing(16, { resists: ["slashing"] }), ATTACK, seq(d(1), d(1)));
    expect(resisted.messages[1]).toMatchObject({ params: { damage: 1, defense: "resists" } });
    expect(hpAfter(resisted.state)).toBe(19);
    expect(keysOf(step(facing(16, { hp: 2 }), ATTACK, seq(d(1), 0.5, 0.5, 0.5))).slice(0, 3)).toEqual(["battle.miss", "battle.skill.graze", "battle.victory"]);
  });
});
