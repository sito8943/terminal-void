import { describe, expect, it } from "vitest";
import { FULL_BUDGET, NO_EFFECTS } from ".";
import { dice } from "../dice";
import { createEngine } from "../engine";
import { d, heroOf, inBattle, keysOf, never, seq, step, TERMINAL_VOID, withHero } from "../test/helpers";
import type { BattlePhase, GameState } from "../types";

const ATTACK = { type: "attack" } as const;
const END = { type: "endTurn" } as const;
const battle = (s: GameState) => s.phase as BattlePhase;

describe("attack rolls", () => {
  it("d20 + bonus reaches the AC → weapon dice + the hero's bonus", () => {
    // orc AC 13, hunter +7: 6 is enough
    const r = step(inBattle("orc", { inventory: [] }), ATTACK, seq(d(6)));
    expect(r.messages[0]).toMatchObject({
      key: "battle.hit",
      params: { attacker: "Sito", damage: 7, plus: 3, roll: 6, bonus: 7, ac: 13, crit: 20, advantage: 0, dice: "4" },
    });
    expect(battle(r.state).enemies[0]?.hp).toBe(8);
    expect(step(inBattle("orc"), ATTACK, seq(d(5))).messages[0]).toMatchObject({ key: "battle.miss", params: { roll: 5 } });
  });

  it("1 always misses; 20 rolls the damage dice twice, but not the bonus", () => {
    const hero = { weapon: { id: "test", type: "weapon" as const, damage: dice(1, 6), bonus: 20 } };
    expect(step(inBattle("slime", hero), ATTACK, seq(d(1))).messages[0]?.key).toBe("battle.miss");
    const crit = step(inBattle("ogre", { weapon: { id: "test", type: "weapon" as const, damage: dice(1, 6) } }), ATTACK, seq(d(20), 0.99, 0.99));
    expect(crit.messages[0]).toMatchObject({ key: "battle.crit", params: { dice: "2d6", diceRoll: 12, damage: 15 } });
  });

  it("a weapon can crit earlier", () => {
    const hero = { weapon: { id: "test", type: "weapon" as const, damage: dice(1, 6), crit: 18 } };
    expect(step(inBattle("ogre", hero), ATTACK, seq(d(18), 0, 0)).messages[0]?.key).toBe("battle.crit");
  });
});

describe("the hero's turn", () => {
  it("enemies wait until the turn ends", () => {
    const s0 = inBattle("ogre");
    const hit = step(s0, ATTACK, seq(d(10)));
    expect(keysOf(hit)).toEqual(["battle.hit"]);
    expect(battle(hit.state).budget).toEqual({ ...FULL_BUDGET, actions: 0, hit: { index: 0, crit: false, ranged: false } });
    expect(step(hit.state, ATTACK, never)).toMatchObject({ state: hit.state, messages: [{ key: "error.noAction" }] });
    const end = step(hit.state, END, seq(d(2)));
    expect(keysOf(end)).toEqual(["battle.miss", "battle.turn"]);
    expect(battle(end.state).budget).toEqual(FULL_BUDGET);
  });

  it("passes by itself when nothing is left to do", () => {
    const r = step(inBattle("ogre", heroOf("mage", 1)), ATTACK, seq(d(10), d(2)));
    expect(keysOf(r)).toEqual(["battle.hit", "battle.miss", "battle.turn"]);
  });

  it("a potion is a bonus action: the hero can still attack, but not drink again", () => {
    const s0 = inBattle("ogre", { hp: 2 });
    const r = step(s0, { type: "usePotion" }, never);
    expect(r.messages[0]).toMatchObject({ key: "battle.potion", params: { hp: 10 } });
    expect(battle(r.state).budget).toMatchObject({ actions: 1, bonus: false });
    const hurt = { ...r.state, character: { ...r.state.character!, hp: 5 } };
    expect(keysOf(step(hurt, { type: "usePotion" }, never))).toEqual(["error.noBonus"]);
    expect(keysOf(step(inBattle("ogre"), { type: "usePotion" }, never))).toEqual(["inventory.hpFull"]);
    expect(keysOf(step(inBattle("ogre", { inventory: [], hp: 2 }), { type: "usePotion" }, never))).toEqual(["battle.noPotions"]);
  });

  it("picks a potion by its id", () => {
    const big = { id: "greater_potion", type: "potion" as const, effect: { hp: dice(0, 0, 9) } };
    const s0 = inBattle("ogre", { hp: 1, inventory: [...withHero().character!.inventory, big] });
    const r = step(s0, { type: "usePotion", id: "greater_potion" }, never);
    expect(r.state.character?.hp).toBe(10);
    expect(r.state.character?.inventory.map((i) => i.id)).toEqual(["potion", "potion"]);
  });

  it("two attacks per action from level 5, each on any enemy", () => {
    const s0 = inBattle(["ogre", "ogre"], heroOf("warrior", 5));
    const first = step(s0, { ...ATTACK, target: 0 }, seq(d(10)));
    expect(battle(first.state).budget).toMatchObject({ actions: 0, attacks: 1 });
    const second = step(first.state, { ...ATTACK, target: 1 }, seq(d(10)));
    expect(battle(second.state).enemies.map((e) => e.hp)).toEqual([60, 60]);
    expect(battle(second.state).budget).toMatchObject({ actions: 0, attacks: 0 });
  });

  it("a bad target costs nothing", () => {
    const s0 = inBattle("ogre");
    expect(step(s0, { ...ATTACK, target: 3 }, never)).toMatchObject({ state: s0, messages: [{ key: "error.noTarget" }] });
  });
});

describe("turn order", () => {
  it("those after the hero act, then those before, already in the next round", () => {
    const s0 = inBattle(["goblin", "wolf", "orc"], { hp: 12 }, { order: [2, "hero", 0, 1] });
    const r = step(s0, END, seq(d(2)));
    // The goblin also tries to hide after its attack (Nimble Escape).
    const attacks = r.messages.filter(({ key }) => key === "battle.hit" || key === "battle.miss");
    expect(attacks.slice(0, 3).map((m) => (m.params as { attacker: { id: string } }).attacker.id)).toEqual(["goblin", "wolf", "orc"]);
    expect(keysOf(r).at(-1)).toBe("battle.turn");
  });

  it("the fallen lose their turn", () => {
    const s0 = inBattle(["goblin", "wolf"]);
    const phase = battle(s0);
    const down = { ...s0, phase: { ...phase, enemies: phase.enemies.map((e, i) => (i === 0 ? { ...e, hp: 0 } : e)) } };
    expect(keysOf(step(down, END, seq(d(2))))).toEqual(["battle.miss", "battle.turn"]);
  });
});

describe("enemies' turns", () => {
  it("hit the hero with their own bonus and dice", () => {
    // orc +5 against AC 14: 9 hits, 1d12+3
    const r = step(inBattle("orc"), END, seq(d(9), 0));
    expect(r.messages[0]).toMatchObject({ key: "battle.hit", params: { damage: 4, bonus: 5, ac: 14, dice: "1d12+3" } });
    expect(r.state.character?.hp).toBe(8);
  });

  it("a named attack is said, and each attack picks one of its attacks: its own dice, bonus and damage type", () => {
    const s0 = inBattle("orc");
    const phase = battle(s0);
    const orc = phase.enemies[0]!;
    const attack = { ...orc.attack, name: "greataxe", or: [{ name: "javelin", damage: dice(1, 6, 3), damageType: "piercing", bonus: 9 }] };
    const armed: GameState = { ...s0, phase: { ...phase, enemies: [{ ...orc, attack }] } };
    // The first draw picks the attack: low → the greataxe (+5), high → the javelin (+9).
    const axe = step(armed, END, seq(0, d(9), 0));
    expect(axe.messages[0]).toMatchObject({ key: "battle.hit", params: { weapon: { ref: "attack", id: "greataxe" }, bonus: 5, dice: "1d12+3" } });
    const javelin = step(armed, END, seq(0.99, d(5), 0));
    expect(javelin.messages[0]).toMatchObject({ key: "battle.hit", params: { weapon: { ref: "attack", id: "javelin" }, bonus: 9, dice: "1d6+3", damage: 4 } });
    // Unnamed, with no other attacks: no pick, no weapon.
    const { name: _, or: __, ...plain } = orc.attack;
    const unnamed: GameState = { ...s0, phase: { ...phase, enemies: [{ ...orc, attack: plain }] } };
    expect(step(unnamed, END, seq(d(9), 0)).messages[0]?.params).not.toHaveProperty("weapon");
  });

  it("some attack several times", () => {
    expect(keysOf(step(inBattle("troll"), END, seq(d(2))))).toEqual(["battle.miss", "battle.miss", "battle.miss", "battle.turn"]);
  });

  it("trolls regenerate unless fire hurt them", () => {
    const s0 = inBattle("troll");
    const phase = battle(s0);
    const hurt = (effects = {}): GameState => ({ ...s0, phase: { ...phase, enemies: [{ ...phase.enemies[0]!, hp: 50 }], effects: { ...NO_EFFECTS, ...effects } } });
    const healed = step(hurt(), END, seq(d(2)));
    expect(healed.messages[0]).toMatchObject({ key: "battle.regenerates", params: { hp: 15 } });
    const burned = step(hurt({ burned: { 0: true } }), END, seq(d(2)));
    expect(burned.messages[0]?.key).toBe("battle.burned");
    expect(battle(burned.state).enemies[0]?.hp).toBe(50);
    expect(step(burned.state, END, seq(d(2))).messages[0]?.key).toBe("battle.regenerates");
  });

  it("an enemy gets a share of its MP back each turn, up to what it started with", () => {
    const s0 = inBattle("troll");
    const phase = battle(s0);
    const withMp = (mp: number): GameState => ({ ...s0, phase: { ...phase, enemies: [{ ...phase.enemies[0]!, mp, maxMp: 10, regeneratesMp: 0.3 }] } });
    const back = step(withMp(5), END, seq(d(2)));
    expect(back.messages[0]).toMatchObject({ key: "battle.regeneratesMp", params: { mp: 3 } });
    expect(battle(back.state).enemies[0]?.mp).toBe(8);
    expect(step(withMp(9), END, seq(d(2))).messages[0]).toMatchObject({ params: { mp: 1 } });
    expect(keysOf(step(withMp(10), END, seq(d(2))))).not.toContain("battle.regeneratesMp");
    // Its type's, when it has none of its own: 5% of 10 is 1 at least.
    const typed = { ...TERMINAL_VOID, enemyTypes: { ...TERMINAL_VOID.enemyTypes, giant: { regeneratesMp: 0.05 } } };
    const giant: GameState = { ...s0, phase: { ...phase, enemies: [{ ...phase.enemies[0]!, type: "giant", mp: 0, maxMp: 10 }] } };
    expect(createEngine(typed).step(giant, END, seq(d(2))).messages[0]).toMatchObject({ key: "battle.regeneratesMp", params: { mp: 1 } });
  });
});

describe("the end of a battle", () => {
  it("each enemy gives its XP and gold as it falls; victory doesn't heal", () => {
    const s0 = inBattle(["goblin", "goblin"], { hp: 3, xp: 0 });
    const first = step(s0, ATTACK, seq(d(12)));
    expect(keysOf(first).slice(0, 3)).toEqual(["battle.hit", "battle.victory", "battle.rewards"]);
    const one = first.state;
    expect(one).toMatchObject({ phase: { kind: "battle" }, character: { xp: 25, gold: 3, defeatedEnemies: ["goblin"] } });
    const again = step(one, END, seq(d(2))).state;
    const r = step(again, ATTACK, seq(d(12)));
    expect(keysOf(r)).toEqual(["battle.hit", "battle.victory", "battle.rewards"]);
    expect(r.state).toMatchObject({ phase: { kind: "explore" }, character: { hp: 3, xp: 50, gold: 6, defeatedEnemies: ["goblin"] } });
    expect(r.state.log.at(-1)?.key).toBe("log.victory");
  });

  it("what was earned stays after losing or fleeing", () => {
    const s0 = inBattle(["goblin", "ogre"], { hp: 1, xp: 0, gold: 0 });
    const one = step(s0, { ...ATTACK, target: 0 }, seq(d(12))).state;
    const lost = step(one, END, seq(d(19), 0, 0)).state;
    expect(lost).toMatchObject({ phase: { kind: "explore" }, character: { xp: 25, gold: 2, defeatedEnemies: ["goblin"] } });
    const next = { ...one, phase: { ...battle(one), budget: FULL_BUDGET } };
    expect(step(next, { type: "flee" }, seq(d(11))).state).toMatchObject({ phase: { kind: "explore" }, character: { xp: 25, gold: 3 } });
  });

  it("levelling up in the middle of a battle adds the new HP at once", () => {
    const r = step(inBattle(["goblin", "ogre"], { xp: 90 }), { ...ATTACK, target: 0 }, seq(d(12)));
    expect(r.state).toMatchObject({ phase: { kind: "battle" }, character: { level: 2, xp: 15, hp: 20 } });
  });

  it("levelling up", () => {
    const r = step(inBattle("goblin", { xp: 90 }), ATTACK, seq(d(12)));
    expect(r.state.character).toMatchObject({ level: 2, xp: 15, hp: 20 });
    expect(keysOf(r)).toContain("battle.levelUp");
  });

  it("defeat: wakes up at the respawn room, healed, with half the gold", () => {
    const s0 = { ...inBattle("ogre", { hp: 1, gold: 11 }), respawn: "stack_ruins" as const };
    const r = step(s0, END, seq(d(15), 0, 0));
    expect(r.state).toMatchObject({ phase: { kind: "explore" }, room: "stack_ruins", character: { hp: 12, gold: 6 } });
    expect(keysOf(r).slice(-3)).toEqual(["battle.defeat.1", "battle.defeat.2", "battle.goldLost"]);
  });

  it("flee takes the action", () => {
    const away = step(inBattle("ogre"), { type: "flee" }, seq(d(11)));
    expect(away.state.phase.kind).toBe("explore");
    const stuck = step(inBattle("ogre"), { type: "flee" }, seq(d(10)));
    expect(keysOf(stuck)).toEqual(["battle.fleeFailed"]);
    expect(keysOf(step(stuck.state, { type: "flee" }, never))).toEqual(["error.noAction"]);
  });
});
