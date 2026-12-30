import { describe, expect, it } from "vitest";
import { flat } from "../dice";
import { createEngine } from "../engine";
import type { GameData } from "../game-data";
import { d, heroOf, inBattle, keysOf, never, seq, TERMINAL_VOID } from "../test/helpers";
import type { BattlePhase, Enemy, GameState, Skill, Spell } from "../types";
import { NO_EFFECTS } from "./constants";

/** Terminal Void with a warlock's pact for its mage, and nothing else of it. */
const hex: Skill = {
  id: "hex", classes: { mage: 1 }, cost: "bonus",
  effects: [{ do: "mark" }, { do: "damage", when: "hit", dice: flat(3), if: "marked", damageType: "necrotic", spells: true }],
};
const cunning: Skill = { id: "cunning", classes: { mage: 1 }, cost: "passive", effects: [{ do: "damage", when: "hit", dice: flat(2), if: "marked" }] };
const blessing: Skill = { id: "blessing", classes: { mage: 3 }, cost: "passive", effects: [{ do: "heal", when: "kill", dice: flat(3), perLevel: 1 }] };
const blast: Spell = { id: "blast", classes: { mage: 1 }, cost: 0, effects: [{ do: "damage", dice: flat(5), damageType: "force", roll: "attack" }] };
const wave: Spell = { id: "wave", classes: { mage: 1 }, cost: 0, effects: [{ do: "damage", to: "enemies", dice: flat(4), damageType: "force", save: "con" }] };
const rebuke: Spell = { id: "rebuke", classes: { mage: 1 }, cost: 2, reaction: true, effects: [{ do: "damage", dice: flat(10), damageType: "fire", save: "dex" }] };
const dart: Spell = { id: "dart", cost: 0, effects: [{ do: "damage", dice: flat(2) }] };

const game = (skills: Skill[], spells: Spell[]): GameData => ({
  ...TERMINAL_VOID,
  skills: Object.fromEntries(skills.map((s) => [s.id, s])),
  spells: Object.fromEntries(spells.map((s) => [s.id, s])),
  damageTypes: { force: {}, necrotic: {}, fire: {} },
});

const battle = (s: GameState) => s.phase as BattlePhase;
const hpOf = (s: GameState, i = 0) => battle(s).enemies[i]?.hp;

/** The mage against ogres at 40 HP that always do 4, with these changes. */
function facing(level = 1, foe: Partial<Enemy> = {}, phase: Partial<BattlePhase> = {}, count = 1): GameState {
  const s = inBattle(Array.from({ length: count }, () => "ogre" as const), heroOf("mage", level, { inventory: [] }), phase);
  const enemies = battle(s).enemies.map((e) => ({ ...e, hp: 40, maxHp: 40, attack: { bonus: 5, damage: flat(4), count: 1 }, ...foe }));
  return { ...s, phase: { ...battle(s), enemies } };
}

/** The first ogre is marked. */
const marked = (foe: Partial<Enemy> = {}) => facing(1, foe, { effects: { ...NO_EFFECTS, marked: 0 } });
const cast = (spell: string) => ({ type: "cast", spell, target: 0 }) as const;
/** The mage hurt, and two ogres that never hit. */
const wounded = (level: number, hp: number, foeHp = 5) => {
  const s = facing(level, { hp: foeHp, attack: { bonus: -30, damage: flat(1), count: 1 } }, {}, 2);
  return { ...s, character: s.character && { ...s.character, hp } };
};

describe("extraDamage with spells (Hex)", () => {
  const { step } = createEngine(game([hex, cunning], [blast, wave]));

  it("lands on a spell that rolls to attack, and only the one that says so", () => {
    const r = step(marked(), cast("blast"), seq(d(15)));
    expect(r.messages.slice(0, 2)).toMatchObject([{ key: "battle.spell.strike" }, { key: "battle.skill.extra", params: { skill: { ref: "skill", id: "hex" }, damage: 3 } }]);
    expect(keysOf(r).filter((key) => key === "battle.skill.extra")).toHaveLength(1);
    expect(hpOf(r.state)).toBe(32);
  });

  it("both land on a weapon hit", () => {
    expect(keysOf(step(marked(), { type: "attack" }, seq(d(15)))).filter((key) => key === "battle.skill.extra")).toHaveLength(2);
  });

  it("not on a miss, nor on a spell with a save, nor on an enemy without the mark", () => {
    expect(keysOf(step(marked(), cast("blast"), seq(d(1))))).not.toContain("battle.skill.extra");
    expect(keysOf(step(marked(), cast("wave"), seq(d(1))))).not.toContain("battle.skill.extra");
    expect(keysOf(step(facing(), cast("blast"), seq(d(15))))).not.toContain("battle.skill.extra");
  });

  it("is of its own damage type", () => {
    const r = step(marked({ immune: ["necrotic"] }), cast("blast"), seq(d(15)));
    expect(r.messages[1]).toMatchObject({ params: { damage: 0, defense: "immune", damageType: { id: "necrotic" } } });
    expect(hpOf(r.state)).toBe(35);
  });
});

describe("a reaction spell with damage (Hellish Rebuke)", () => {
  const { step } = createEngine(game([], [rebuke, dart]));
  const END = { type: "endTurn" } as const;

  it("answers the enemy that hurt the hero, once until their next turn", () => {
    const s = facing(3, {}, {}, 2);
    const r = step(s, END, seq(d(15), d(1), d(15)));
    expect(keysOf(r)).toEqual(["battle.hit", "battle.spell.answer", "battle.spell.burst", "battle.hit", "battle.turn"]);
    expect(r.messages[1]).toMatchObject({ tone: "good", params: { hero: "Ada", spell: { ref: "spell", id: "rebuke" }, cost: 2 } });
    expect([hpOf(r.state, 0), hpOf(r.state, 1)]).toEqual([30, 40]);
    expect(r.state.character?.mp).toBe((s.character?.mp ?? 0) - 2);
    expect(battle(r.state).budget.reaction).toBe(true);
  });

  it("half if the enemy saves", () => {
    const r = step(facing(), END, seq(d(15), d(20)));
    expect(keysOf(r)).toContain("battle.spell.half");
    expect(hpOf(r.state)).toBe(35);
  });

  it("not on a miss, without the MP, nor with reactions off", () => {
    const poor = facing();
    const saving = facing(1, {}, { effects: { ...NO_EFFECTS, reactions: false } });
    expect(keysOf(step(facing(), END, seq(d(1))))).not.toContain("battle.spell.answer");
    expect(keysOf(step({ ...poor, character: poor.character && { ...poor.character, mp: 1 } }, END, seq(d(15), d(1))))).not.toContain("battle.spell.answer");
    expect(keysOf(step(saving, END, seq(d(15), d(1))))).not.toContain("battle.spell.answer");
  });

  it("an enemy it brings down attacks no more", () => {
    const r = step(facing(1, { hp: 8, attack: { bonus: 5, damage: flat(2), count: 3 } }, {}, 2), END, seq(d(15), d(1), d(1)));
    expect(keysOf(r).slice(0, 4)).toEqual(["battle.hit", "battle.spell.answer", "battle.spell.burst", "battle.victory"]);
    expect(keysOf(r).filter((key) => key === "battle.miss" || key === "battle.hit")).toHaveLength(4);
  });

  it("answers a spell too, and wins the battle on the enemy's turn", () => {
    const r = step(facing(1, { hp: 5, spells: ["dart"] }), END, seq(d(1), 0.5));
    expect(keysOf(r).slice(0, 4)).toEqual(["battle.spell.hit", "battle.spell.answer", "battle.spell.burst", "battle.victory"]);
    expect(r.state.phase.kind).not.toBe("battle");
  });

  it("can't be cast by hand", () => {
    expect(keysOf(step(facing(), { type: "cast", spell: "rebuke", target: 0 }, never))).toEqual(["error.reaction"]);
  });
});

describe("healOnKill (Dark One's Blessing)", () => {
  const { step } = createEngine(game([blessing], [blast]));
  const BLAST = { type: "cast", spell: "blast", target: 0 } as const;

  it("gives back its HP and one per level when an enemy falls", () => {
    const r = step(wounded(3, 2), BLAST, seq(d(15), 0.9));
    expect(r.messages.slice(1, 3)).toMatchObject([{ key: "battle.victory" }, { key: "battle.skill.feed", params: { hero: "Ada", skill: { id: "blessing" }, hp: 6 } }]);
    expect(r.state.character?.hp).toBe(8);
  });

  it("nothing if the enemy stands, at full HP, or before its level", () => {
    const full = facing(3, { hp: 5 }, {}, 2);
    expect(keysOf(step(wounded(3, 2, 30), BLAST, seq(d(15), 0.9)))).not.toContain("battle.skill.feed");
    expect(keysOf(step(full, BLAST, seq(d(15), 0.9)))).not.toContain("battle.skill.feed");
    expect(keysOf(step(wounded(2, 2), BLAST, seq(d(15), 0.9)))).not.toContain("battle.skill.feed");
  });
});
