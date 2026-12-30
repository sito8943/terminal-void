import { describe, expect, it } from "vitest";
import { createEngine } from "../engine";
import type { GameData } from "../game-data";
import { d, heroOf, inBattle, keysOf, seq, TERMINAL_VOID } from "../test/helpers";
import type { BattlePhase, GameState } from "../types";
import { startBattle } from "./battle";
import type { BattleIntro } from "./types";

const game: GameData = {
  ...TERMINAL_VOID,
  rules: { ...TERMINAL_VOID.rules, surprised: "surprised" },
  conditions: { ...TERMINAL_VOID.conditions, surprised: { id: "surprised", attacksAgainst: "advantage", ends: ["ownTurn"] } },
};

const battle = (s: GameState) => s.phase as BattlePhase;

/** A warrior against two ogres. Initiative: the hero, then each ogre; the surprised roll two d20 and keep the worst. */
function start(data: GameData, surprised: BattleIntro["surprised"], ...rolls: number[]) {
  const s = inBattle(["ogre", "ogre"], heroOf("warrior", 1, { hp: 99 }));
  return startBattle(data, s, s.character!, battle(s).enemies, seq(...rolls), { surprised, intro: [] });
}

const HERO_FIRST = [d(20), d(1), d(1), d(1), d(1)];

describe("rules.surprised", () => {
  it("without the rule, surprise gives no condition", () => {
    const { rules, ...rest } = game;
    const { surprised: _, ...plain } = rules;
    const r = start({ ...rest, rules: plain }, "enemies", ...HERO_FIRST);
    expect(battle(r.state).effects).toMatchObject({ conditions: {}, heroConditions: [] });
    expect(keysOf(r)).not.toContain("battle.condition.start");
  });

  it("surprised enemies all get it, and the hero who acts first attacks with advantage", () => {
    const r = start(game, "enemies", ...HERO_FIRST);
    expect(battle(r.state).effects).toMatchObject({ conditions: { 0: ["surprised"], 1: ["surprised"] }, heroConditions: [] });
    expect(keysOf(r).filter((key) => key === "battle.condition.start")).toHaveLength(2);
    const hit = createEngine(game).step(r.state, { type: "attack" }, seq(d(3), d(15), 0));
    expect(hit.messages[0]).toMatchObject({ params: { roll: 15, other: 3, advantage: 1 } });
  });

  it("each one loses it at the start of its own turn", () => {
    const r = start(game, "enemies", ...HERO_FIRST);
    const after = createEngine(game).step(r.state, { type: "endTurn" }, seq(d(1)));
    expect(battle(after.state).effects.conditions).toEqual({ 0: [], 1: [] });
    expect(keysOf(after).filter((key) => key === "battle.condition.end")).toHaveLength(2);
  });

  it("a surprised hero gets it: those who act first have advantage, and it ends when the hero's turn starts", () => {
    // The hero rolls two d20 (1, 1); both ogres 20, and each attacks with advantage and misses.
    const r = start(game, "hero", d(1), d(1), d(20), d(20), d(1));
    expect(r.messages).toEqual(expect.arrayContaining([expect.objectContaining({ key: "battle.condition.start", tone: "bad" })]));
    expect(r.messages.find((m) => m.key === "battle.miss")).toMatchObject({ params: { advantage: 1 } });
    expect(keysOf(r)).toContain("battle.condition.end");
    expect(battle(r.state).effects.heroConditions).toEqual([]);
  });
});
