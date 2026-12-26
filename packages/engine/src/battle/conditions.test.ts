import { describe, expect, it } from "vitest";
import { flat } from "../dice";
import { createEngine } from "../engine";
import { d, heroOf, inBattle, keysOf, never, seq, step, TERMINAL_VOID } from "../test/helpers";
import type { GameData } from "../game-data";
import type { BattlePhase, GameState } from "../types";
import { combine, conditionAdvantage } from "./conditions";
import { NO_EFFECTS } from "./constants";

/** A game without a `conditions` table: the built-in prone and paralyzed. */
const G = { rules: {} } as unknown as GameData;

const battle = (s: GameState) => s.phase as BattlePhase;
const SHOVE = { type: "skill", skill: "shove", target: 0 } as const;
const ATTACK = { type: "attack" } as const;
const END = { type: "endTurn" } as const;

describe("prone", () => {
  it("advantage and disadvantage cancel; a prone target is easy up close and hard from afar; a prone attacker attacks worse", () => {
    expect([combine(1, -1), combine(1, 0, 1), combine(0, -1), combine()]).toEqual([0, 1, -1, 0]);
    const P = ["prone"] as const;
    expect([conditionAdvantage(G, [], P, false), conditionAdvantage(G, [], P, true), conditionAdvantage(G, P, [], false), conditionAdvantage(G, P, P, false)]).toEqual([1, -1, -1, 0]);
    // Paralyzed: easier to hit, even from afar.
    expect([conditionAdvantage(G, [], ["paralyzed"], true), conditionAdvantage(G, [], ["paralyzed", "prone"], true)]).toEqual([1, 0]);
  });

  it("the warrior's Shove: the enemy saves with its best of STR and DEX against 8 + STR + proficiency, or falls", () => {
    // DC 8 + 3 + 2 = 13; the ogre's STR 19 saves at +4.
    const s0 = inBattle("ogre", heroOf("warrior", 1));
    const kept = step(s0, SHOVE, seq(d(9)));
    expect(kept.messages[0]).toMatchObject({ key: "battle.condition.resist", params: { condition: "prone", roll: 9, bonus: 4, dc: 13 } });
    const down = step(s0, SHOVE, seq(d(8)));
    expect(down.messages[0]).toMatchObject({ key: "battle.condition.gain", params: { target: { ref: "enemy", id: "ogre" }, roll: 8 } });
    expect(battle(down.state)).toMatchObject({ effects: { conditions: { 0: ["prone"] } }, budget: { bonus: false } });
    // Hitting it up close: advantage.
    expect(step(down.state, ATTACK, seq(d(3), d(12), 0)).messages[0]).toMatchObject({ params: { roll: 12, other: 3, advantage: 1 } });
    // Shoving it again does nothing.
    expect(keysOf(step(inBattle("ogre", heroOf("warrior", 1), { effects: { ...NO_EFFECTS, conditions: { 0: ["prone"] } } }), SHOVE, never))).toEqual(["error.alreadyProne"]);
  });

  it("a prone enemy stands up at the start of its turn", () => {
    const s0 = inBattle("ogre", heroOf("warrior", 1), { effects: { ...NO_EFFECTS, conditions: { 0: ["prone"] } } });
    const r = step(s0, END, seq(d(1)));
    expect(r.messages[0]).toMatchObject({ key: "battle.condition.end", params: { target: { ref: "enemy", id: "ogre" }, condition: "prone" } });
    expect(battle(r.state).effects.conditions[0]).toEqual([]);
  });

  it("the wolf's Bite knocks the hero down unless they save (STR, DC 11); others hit them more easily; they stand up on their turn", () => {
    const s0 = inBattle(["wolf", "wolf"], heroOf("warrior", 1, { hp: 99 }));
    // Both wolves roll twice: Pack Tactics, with the other one standing. The first hits (15 of 15 and 1) and the warrior's STR save
    // (+3) makes 7 + 3 < 11: down. The second one has advantage anyway.
    const r = step(s0, END, seq(d(15), d(1), 0, d(7), d(4), d(16), 0, d(20)));
    expect(keysOf(r).slice(0, 4)).toEqual(["battle.hit", "battle.condition.gain", "battle.hit", "battle.condition.end"]);
    expect([r.messages[0], r.messages[2]]).toMatchObject([{ params: { roll: 15, other: 1, advantage: 1 } }, { params: { roll: 16, other: 4, advantage: 1 } }]);
    expect(battle(r.state).effects.heroConditions).toEqual([]);
    // Saving keeps them on their feet.
    expect(keysOf(step(s0, END, seq(d(15), d(1), 0, d(8), d(1), d(1))))[1]).toBe("battle.condition.resist");
  });
});

describe("paralyzed", () => {
  const ghoul = inBattle("ghoul", heroOf("warrior", 1, { hp: 99 }));

  it("the ghoul's Claws: a CON save (DC 10) or paralyzed; then its claws hit with advantage, and every hit is critical", () => {
    // Claws hit (15); the warrior's CON save +4 (14, proficient): 5 + 4 < 10. The second claw rolls twice (13 and 2) and its hit is critical.
    const r = step(ghoul, END, seq(d(15), 0, 0, d(5), d(13), d(2), 0, 0));
    expect(keysOf(r).slice(0, 3)).toEqual(["battle.hit", "battle.condition.gain", "battle.crit"]);
    expect(r.messages[1]).toMatchObject({ params: { condition: "paralyzed", roll: 5, bonus: 4, dc: 10 } });
    expect(r.messages[2]).toMatchObject({ params: { roll: 13, other: 2, advantage: 1 } });
  });

  it("not on elves", () => {
    const elf = inBattle("ghoul", { ...heroOf("warrior", 1, { hp: 99 }), race: "elf" });
    expect(keysOf(step(elf, END, seq(d(15), 0, 0, d(1), d(1))))).not.toContain("battle.condition.gain");
  });

  it("a paralyzed hero loses their turn and saves at its end; a STR or DEX save fails by itself", () => {
    const held = { ...NO_EFFECTS, heroConditions: ["paralyzed"] as const, heroSaves: { paralyzed: { save: "con", dc: 10, turns: 0 } } };
    const s0 = inBattle("ghoul", heroOf("warrior", 1, { hp: 99 }), { effects: held });
    // The ghoul misses twice (1s); the warrior's save: 9 + 4 = 13 frees them.
    const freed = step(s0, END, seq(d(1), d(1), d(9)));
    expect(keysOf(freed)).toContain("battle.condition.end");
    expect(battle(freed.state).effects).toMatchObject({ heroConditions: [], heroSaves: {} });
    const wolf = inBattle("wolf", heroOf("warrior", 1, { hp: 99 }), { effects: held });
    // Paralyzed, the wolf's Bite (STR) knocks them down, whatever the roll.
    expect(keysOf(step(wolf, END, seq(d(15), 0, d(20))))).toContain("battle.condition.gain");
  });
});

/** An ogre battle with these conditions on the hero, or on the ogre. */
const onHero = (conditions: string[]) => inBattle("ogre", heroOf("warrior", 1, { hp: 99 }), { effects: { ...NO_EFFECTS, heroConditions: conditions } });
const onOgre = (conditions: string[]) => inBattle("ogre", heroOf("warrior", 1, { hp: 99 }), { effects: { ...NO_EFFECTS, conditions: { 0: conditions } } });

describe("a game's own conditions", () => {
  const own = createEngine({
    ...TERMINAL_VOID,
    conditions: {
      poisoned: { id: "poisoned", ownAttacks: "disadvantage" },
      burning: { id: "burning", hurts: { dice: flat(3), damageType: "fire" }, ends: [{ turns: 1 }] },
      dazed: { id: "dazed", skipsTurn: true, ends: ["damage"] },
      charmed: { id: "charmed", cantAttack: true },
      grappled: { id: "grappled", cantFlee: true },
    },
  });

  it("Poisoned: the hero's attacks roll twice and keep the worse", () => {
    expect(own.step(onHero(["poisoned"]), ATTACK, seq(d(12), d(3), 0)).messages[0]).toMatchObject({ params: { roll: 3, other: 12, advantage: -1 } });
  });

  it("Burning: its damage at the start of the turn, of its type; it ends after its turns", () => {
    const s0 = onOgre(["burning"]);
    const r = own.step(s0, END, seq(d(1)));
    expect(r.messages[0]).toMatchObject({ key: "battle.condition.hurts", params: { condition: "burning", damage: 3 } });
    expect(battle(r.state).enemies[0]?.hp).toBe((battle(s0).enemies[0]?.hp ?? 0) - 3);
    expect(keysOf(r)).toContain("battle.condition.end");
    expect(battle(r.state).effects.conditions[0]).toEqual([]);
  });

  it("Dazed: it loses its turns, and a hit ends it", () => {
    const s0 = onOgre(["dazed"]);
    // The ogre does nothing: no roll at all.
    expect(keysOf(own.step(s0, END, never))).not.toContain("battle.hit");
    const hit = own.step(s0, ATTACK, seq(d(18), 0));
    expect(keysOf(hit)).toContain("battle.condition.end");
    expect(battle(hit.state).effects.conditions[0]).toEqual([]);
  });

  it("Charmed can't attack; Grappled can't flee", () => {
    expect(keysOf(own.step(onHero(["charmed"]), ATTACK, never))).toEqual(["error.cantAttack"]);
    expect(keysOf(own.step(onHero(["grappled"]), { type: "flee" }, never))).toEqual(["error.cantFlee"]);
  });

  it("a game without the table keeps prone and paralyzed", () => {
    expect(conditionAdvantage({ ...TERMINAL_VOID, conditions: undefined }, [], ["prone"], false)).toBe(1);
    expect(conditionAdvantage({ ...TERMINAL_VOID, conditions: { prone: { id: "prone" } } }, [], ["prone"], false)).toBe(0);
  });
});
