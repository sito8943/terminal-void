import { describe, expect, it } from "vitest";
import { dice } from "../dice";
import { createEngine } from "../engine";
import type { GameData } from "../game-data";
import { d, heroOf, inBattle, keysOf, never, seq, TERMINAL_VOID } from "../test/helpers";
import type { BattlePhase, Character, GameState, Skill } from "../types";
import { NO_EFFECTS } from "./constants";

/** Terminal Void with a barbarian's skills for its warrior (and nothing else of it), slashing goblins and a physical group. */
const { ogre } = TERMINAL_VOID.enemies;
const SKILLS: Record<string, Skill> = {
  rage: { id: "rage", classes: { warrior: 1 }, target: "self", cost: "bonus", uses: 1, effects: [{ do: "gainCondition", condition: "raging" }] },
  reckless: { id: "reckless", classes: { warrior: 1 }, target: "self", cost: "free", effects: [{ do: "gainCondition", condition: "reckless" }] },
  frenzy: { id: "frenzy", classes: { warrior: 1 }, target: "self", cost: "passive", effects: [{ do: "extraDamage", dice: dice(2, 6), when: "advantage", while: "raging", oncePerTurn: true }] },
};
const GAME: GameData = {
  ...TERMINAL_VOID,
  skills: SKILLS,
  conditions: {
    raging: { id: "raging", damageBonus: 2, resists: ["physical"] },
    reckless: { id: "reckless", ownAttacks: "advantage", attacksAgainst: "advantage", ends: ["ownTurn"] },
  },
  damageTypes: { physical: {}, slashing: { of: "physical" }, fire: {} },
  enemies: { ...TERMINAL_VOID.enemies, ogre: { ...ogre!, attack: { bonus: 6, count: 1, damage: { count: 0, sides: 1, bonus: 11 }, damageType: "slashing" }, skills: [], hp: 99 } },
};
const { createEnemy, step } = createEngine(GAME);

const battle = (s: GameState) => s.phase as BattlePhase;
const use = (skill: string) => ({ type: "skill", skill }) as const;
const ATTACK = { type: "attack" } as const;
const END = { type: "endTurn" } as const;

/** The warrior (level 1, 99 HP, a flat weapon of 4) against the ogre, with these conditions already on. */
function facing({ hero = [], enemy = [], skills, over = {} }: { hero?: string[]; enemy?: string[]; skills?: string[]; over?: Partial<Character> } = {}): GameState {
  const s = inBattle("ogre", heroOf("warrior", 1, { hp: 99, ...over }), { effects: { ...NO_EFFECTS, heroConditions: hero, conditions: { 0: enemy } } });
  return { ...s, phase: { ...battle(s), enemies: [{ ...createEnemy("ogre"), ...(skills && { skills }) }] } };
}
const damageOf = (r: { messages: { key: string; params: object }[] }) => r.messages.find(({ key }) => key === "battle.hit")?.params;

describe("a condition the hero gives themselves", () => {
  it("comes with no roll, is refused while it lasts, and without an end stays the whole battle", () => {
    const raging = step(facing(), use("rage"), never);
    expect(raging.messages[0]).toMatchObject({ key: "battle.condition.start", params: { target: "Ada", condition: "raging" }, tone: "good" });
    expect(battle(raging.state)).toMatchObject({ effects: { heroConditions: ["raging"] }, budget: { bonus: false, actions: 1 } });
    // The ogre misses, and the next turn starts.
    const next = step(raging.state, END, seq(d(1)));
    expect(battle(next.state).effects.heroConditions).toEqual(["raging"]);
    expect(keysOf(step(facing({ hero: ["raging"] }), use("rage"), never))).toEqual(["error.alreadyHas"]);
  });

  it("adds its damage to weapon hits, not doubled by a critical", () => {
    const plain = damageOf(step(facing(), ATTACK, seq(d(15), 0))) as { damage: number; plus: number };
    expect(damageOf(step(facing({ hero: ["raging"] }), ATTACK, seq(d(15), 0)))).toMatchObject({ damage: plain.damage + 2, plus: plain.plus + 2 });
    const crit = (hero: string[]) => battle(step(facing({ hero }), ATTACK, seq(d(20), 0)).state).enemies[0]!.hp;
    expect(crit([]) - crit(["raging"])).toBe(2);
  });

  it("resists its damage types: half of 11 slashing, and the hit line says so", () => {
    const hit = step(facing({ hero: ["raging"] }), END, seq(d(15)));
    expect(damageOf(hit)).toMatchObject({ damage: 5, defense: "resists", damageType: { id: "slashing" } });
    expect(hit.state.character!.hp).toBe(94);
    expect(step(facing(), END, seq(d(15))).state.character!.hp).toBe(88);
  });

  it("a resistance of their race doesn't add up with it", () => {
    const races = { ...GAME.races, stone: { id: "stone", resists: ["slashing"] } };
    const own = createEngine({ ...GAME, races });
    expect(own.step(facing({ hero: ["raging"], over: { race: "stone" } }), END, seq(d(15))).state.character!.hp).toBe(94);
  });
});

describe("Reckless Attack", () => {
  it("advantage both ways until the hero's next turn, free, and only with an attack left", () => {
    const s = step(facing(), use("reckless"), never).state;
    expect(battle(s).budget).toMatchObject({ actions: 1, bonus: true });
    const hit = step(s, ATTACK, seq(d(3), d(15), 0));
    expect(damageOf(hit)).toMatchObject({ roll: 15, other: 3, advantage: 1 });
    // The ogre rolls twice too; then the hero's turn starts and it is over.
    const back = step(hit.state, END, seq(d(2), d(16)));
    expect(damageOf(back)).toMatchObject({ roll: 16, other: 2, advantage: 1 });
    expect(battle(back.state).effects.heroConditions).toEqual([]);
    // With the attack spent, it would only be a cost.
    expect(keysOf(step(step(facing(), ATTACK, seq(d(1))).state, use("reckless"), never))).toEqual(["error.noAttackLeft"]);
  });
});

describe("extra damage while a condition is on", () => {
  it("Frenzy needs both the advantage and the rage, once per turn", () => {
    const keys = (hero: string[]) => keysOf(step(facing({ hero }), ATTACK, seq(d(15), d(15), 0)));
    expect(keys(["reckless"])).not.toContain("battle.skill.extra");
    expect(keys(["raging"])).not.toContain("battle.skill.extra");
    const both = step(facing({ hero: ["raging", "reckless"] }), ATTACK, seq(d(15), d(15), 0, 0));
    expect(both.messages.find(({ key }) => key === "battle.skill.extra")).toMatchObject({ params: { skill: { id: "frenzy" }, damage: 2 } });
    // With two attacks, only the first hit has it.
    const s = facing({ hero: ["raging", "reckless"] });
    const twice = { ...s, phase: { ...battle(s), budget: { ...battle(s).budget, attacks: 2 } } };
    const first = step(twice, ATTACK, seq(d(15), d(15), 0, 0));
    expect(keysOf(first)).toContain("battle.skill.extra");
    expect(keysOf(step(first.state, ATTACK, seq(d(15), d(15), 0, 0)))).not.toContain("battle.skill.extra");
  });
});

describe("an enemy", () => {
  it("rages once, hits harder, and resists", () => {
    const r = step(facing({ skills: ["rage"] }), END, seq(d(15)));
    expect(r.messages[0]).toMatchObject({ key: "battle.condition.start", params: { target: { id: "ogre" }, condition: "raging" }, tone: "bad" });
    expect(damageOf(r)).toMatchObject({ damage: 13, plus: 2, diceRoll: 11 });
    expect(keysOf(step(r.state, END, seq(d(15))))).not.toContain("battle.condition.start");
    const slashing = { id: "axe", type: "weapon", damage: { count: 0, sides: 1, bonus: 7 }, damageType: "slashing" } as const;
    const hp = (enemy: string[]) => 99 - battle(step(facing({ enemy, over: { weapon: slashing } }), ATTACK, seq(d(15))).state).enemies[0]!.hp;
    expect(hp(["raging"])).toBe(Math.floor(hp([]) / 2));
  });

  it("attacks recklessly each turn, and is hit more easily for it", () => {
    const r = step(facing({ skills: ["reckless"] }), END, seq(d(2), d(15)));
    expect(damageOf(r)).toMatchObject({ roll: 15, advantage: 1 });
    expect(damageOf(step(r.state, ATTACK, seq(d(3), d(15))))).toMatchObject({ roll: 15, other: 3, advantage: 1 });
  });
});
