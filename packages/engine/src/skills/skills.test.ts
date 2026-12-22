import { describe, expect, it } from "vitest";
import { classSkills, skillDice, skillsOf } from ".";
import { createCharacter } from "../character";
import { CLASS_KEYS, type ClassKey, type EnemyKey, type SkillKey } from "../data";
import { flat } from "../dice";
import { step } from "../step";
import { d, inBattle, never, seq } from "../test/helpers";
import type { BattleEffects, BattlePhase, Character, GameState } from "../types";

/** Mid-battle with a flat weapon (4) so only the skill's own dice roll. */
function fight(cls: ClassKey, enemies: EnemyKey[], over: Partial<Character> = {}, heroFirst = true, effects: Partial<BattleEffects> = {}): GameState {
  const s = inBattle(enemies, { ...createCharacter("Ada", cls), weapon: { id: "test", damage: flat(4) }, ...over }, heroFirst);
  const phase = s.phase as BattlePhase;
  return { ...s, phase: { ...phase, effects: { ...phase.effects, ...effects } } };
}
const use = (s: GameState, skill: SkillKey, rng: Parameters<typeof step>[2], target?: number) => step(s, { type: "skill", skill, target }, rng);
const keys = (r: ReturnType<typeof step>) => r.messages.map((m) => m.key);
const MISS = d(1);
const HIT = [d(11), d(1)];

describe("skills", () => {
  it("every class but the mage starts with two and learns more at levels 3, 5 and 8", () => {
    for (const k of CLASS_KEYS) {
      const at = (level: number) => skillsOf({ ...createCharacter("Ada", k), level }).length;
      expect([1, 2, 3, 5, 8].map(at), k).toEqual(k === "mage" ? [0, 0, 0, 0, 0] : [2, 2, 3, 4, 5]);
      expect(classSkills(createCharacter("Ada", k)), k).toHaveLength(k === "mage" ? 0 : 5);
    }
    expect(keys(use(fight("warrior", ["orc", "orc"]), "cleave", never))).toEqual(["error.unknownSkill"]);
  });

  it("grow with level", () => {
    expect(skillDice(createCharacter("Ada", "rogue"), "sneak_attack")).toEqual({ count: 3, sides: 6, bonus: 0 });
    expect(skillDice({ ...createCharacter("Ada", "rogue"), level: 4 }, "sneak_attack")?.bonus).toBe(6);
    expect(skillDice(createCharacter("Ada", "rogue"), "hide")).toBeNull();
  });

  it("Second Wind heals without playing a round, once", () => {
    const r = use(fight("warrior", ["orc"], { hp: 50 }), "second_wind", seq(0));
    expect(r.state.character?.hp).toBe(56); // 3d10, all ones, + 3
    expect(keys(r)).toEqual(["battle.skill.heal"]);
    expect(r.state.phase).toMatchObject({ effects: { used: { second_wind: 1 } } });
    expect(keys(use(r.state, "second_wind", never))).toEqual(["error.skillSpent"]);
  });

  it("Action Surge strikes twice, the second at half damage", () => {
    const r = use(fight("warrior", ["orc"]), "action_surge", seq(...HIT, ...HIT, MISS));
    expect(keys(r)).toEqual(["battle.skill.use", "battle.hit", "battle.hit", "battle.miss"]);
    expect(r.state.phase).toMatchObject({ enemies: [{ hp: 90 - 14 - 7 }] });
  });

  it("Action Surge goes on to the next enemy when the first falls", () => {
    const s = fight("warrior", ["slime", "slime"]);
    const phase = s.phase as BattlePhase;
    const enemies = phase.enemies.map((e, i) => ({ ...e, hp: i === 0 ? 5 : 18 }));
    const r = use({ ...s, phase: { ...phase, enemies } }, "action_surge", seq(...HIT, ...HIT, MISS), 0);
    expect(r.state.phase).toMatchObject({ enemies: [{ hp: 0 }, { hp: 11 }] });
  });

  it("Hunter's Mark is free and adds damage to hits on that enemy only", () => {
    const marked = use(fight("hunter", ["orc", "wolf"]), "hunters_mark", never, 1);
    expect(marked.state.phase).toMatchObject({ effects: { marked: 1 } });
    const onWolf = step(marked.state, { type: "attack", target: 1 }, seq(...HIT, 0, MISS, MISS));
    expect(onWolf.messages.slice(0, 2)).toMatchObject([{ key: "battle.hit" }, { key: "battle.skill.extra", params: { damage: 1, target: { id: "wolf" } } }]);
    const onOrc = step(marked.state, { type: "attack", target: 0 }, seq(...HIT, MISS, MISS));
    expect(keys(onOrc)).not.toContain("battle.skill.extra");
  });

  it("Volley shoots every enemy at 80% damage", () => {
    const r = use(fight("hunter", ["slime", "slime", "slime"]), "volley", seq(...HIT, ...HIT, ...HIT, MISS, MISS, MISS));
    expect(r.messages.filter((m) => m.key === "battle.hit").map((m) => m.params)).toMatchObject([{ damage: 12 }, { damage: 12 }, { damage: 12 }]);
  });

  it("Sneak Attack needs to act first or be hidden", () => {
    const s0 = fight("rogue", ["orc"], {}, false);
    const refused = use(s0, "sneak_attack", never);
    expect(refused.state).toBe(s0);
    expect(keys(refused)).toEqual(["error.sneakNotReady"]);
    const r = use(fight("rogue", ["orc"]), "sneak_attack", seq(...HIT, 0, 0, 0, MISS));
    expect(r.state.phase).toMatchObject({ enemies: [{ hp: 90 - 16 - 3 }] });
  });

  it("a missed Sneak Attack adds nothing but is spent", () => {
    const r = use(fight("rogue", ["orc"]), "sneak_attack", seq(MISS, MISS));
    expect(r.state.phase).toMatchObject({ enemies: [{ hp: 90 }], effects: { used: { sneak_attack: 1 } } });
  });

  it("Hide: +12 DEF until the next move, whose attack crits", () => {
    // orc attacks 11, dodge 8 + 0 + 12 = 20
    const hid = use(fight("rogue", ["orc"]), "hide", seq(d(11), d(8)));
    expect(keys(hid)).toEqual(["battle.skill.hide", "battle.dodge"]);
    expect(hid.state.phase).toMatchObject({ effects: { hidden: true } });
    // attack roll 2 is a crit now; the orc answers against normal DEF
    const hit = step(hid.state, { type: "attack" }, seq(d(2), d(11), d(8), 0));
    expect(keys(hit)).toEqual(["battle.crit", "battle.hit"]);
    expect(hit.state.phase).toMatchObject({ effects: { hidden: false } });
  });

  it("enemies acting first still face the hidden hero", () => {
    const r = step(fight("rogue", ["orc"], {}, false, { hidden: true }), { type: "attack" }, seq(d(11), d(8), d(2)));
    expect(keys(r)).toEqual(["battle.dodge", "battle.crit"]);
  });

  it("refuses skills of another class and fallen targets", () => {
    expect(keys(use(fight("mage", ["orc"]), "hide", never))).toEqual(["error.unknownSkill"]);
    expect(keys(use(fight("warrior", ["orc"]), "action_surge", never, 5))).toEqual(["error.noTarget"]);
  });
});

describe("skills learned by level", () => {
  const hp = (r: ReturnType<typeof step>) => (r.state.phase as BattlePhase).enemies.map((e) => e.hp);

  it("winning the fight that reaches the level announces the skill", () => {
    const s = fight("warrior", ["slime"], { level: 2, xp: 9999 });
    const phase = s.phase as BattlePhase;
    const r = step({ ...s, phase: { ...phase, enemies: phase.enemies.map((e) => ({ ...e, hp: 1 })) } }, { type: "attack" }, seq(...HIT));
    expect(r.messages).toContainEqual({ key: "battle.skill.learned", params: { skill: { ref: "skill", id: "cleave" } }, tone: "good" });
  });

  it("Cleave: full damage to one, half to another; needs two enemies", () => {
    // level 3 warrior: 14 ATK + 4 = 18
    const r = use(fight("warrior", ["orc", "wolf"], { level: 3 }), "cleave", seq(...HIT, ...HIT, MISS, MISS), 1);
    expect(r.messages.filter((m) => m.key === "battle.hit").map((m) => m.params)).toMatchObject([
      { target: { id: "wolf" }, damage: 18 }, { target: { id: "orc" }, damage: 9 },
    ]);
    expect(keys(use(fight("warrior", ["orc"], { level: 3 }), "cleave", never))).toEqual(["error.needsTwo"]);
  });

  it("Reckless Attack: crits from 15, with 5 DEF less until the next move", () => {
    const r = use(fight("warrior", ["orc"], { level: 5 }), "reckless_attack", seq(d(15), MISS));
    expect(keys(r)).toEqual(["battle.skill.use", "battle.crit", "battle.miss"]);
    expect(r.state.phase).toMatchObject({ effects: { reckless: true } });
    const defense = (s: GameState) => step(s, { type: "attack" }, seq(...HIT, 0, MISS)).messages.find((m) => m.key === "battle.hit")?.params;
    const slow = (reckless: boolean) => fight("warrior", ["orc"], { level: 5 }, false, { reckless });
    const [normal, open] = [defense(slow(false)), defense(slow(true))] as { defense: number }[];
    expect(open!.defense).toBe(normal!.defense - 5);
    expect(step(slow(true), { type: "attack" }, seq(MISS)).state.phase).toMatchObject({ effects: { reckless: false } });
  });

  it("Indomitable: the first killing blow leaves 1 HP, by itself", () => {
    const s0 = fight("warrior", ["orc"], { level: 8, hp: 1 });
    expect(keys(use(s0, "indomitable", never))).toEqual(["error.skillPassive"]);
    const saved = step(s0, { type: "attack" }, seq(MISS, ...HIT, 0));
    expect(keys(saved)).toEqual(["battle.miss", "battle.hit", "battle.skill.endure"]);
    expect(saved.state.character?.hp).toBe(1);
    expect(keys(step(saved.state, { type: "attack" }, seq(MISS, ...HIT, 0)))).toContain("battle.defeat.1");
    expect(keys(step(fight("warrior", ["orc"], { level: 7, hp: 1 }), { type: "attack" }, seq(MISS, ...HIT, 0)))).toContain("battle.defeat.1");
  });

  it("Colossus Slayer: extra damage, only on a hurt enemy", () => {
    const s0 = fight("hunter", ["orc"], { level: 3 });
    expect(keys(use(s0, "colossus_slayer", never))).toEqual(["error.targetUnhurt"]);
    const phase = s0.phase as BattlePhase;
    const hurt = { ...s0, phase: { ...phase, enemies: phase.enemies.map((e) => ({ ...e, hp: 80 })) } };
    const r = use(hurt, "colossus_slayer", seq(...HIT, 0, MISS));
    expect(r.messages[2]).toMatchObject({ key: "battle.skill.extra", params: { damage: 3, dice: "1d8+2" } });
  });

  it("Horde Breaker strikes two enemies; Multiattack one enemy twice", () => {
    const horde = use(fight("hunter", ["orc", "orc"], { level: 5 }), "horde_breaker", seq(...HIT, ...HIT, MISS, MISS));
    const [a, b] = hp(horde);
    expect(a).toBe(b);
    const twice = use(fight("hunter", ["orc", "orc"], { level: 8 }), "multiattack", seq(...HIT, ...HIT, MISS, MISS), 1);
    expect(keys(twice).filter((k) => k === "battle.hit")).toHaveLength(2);
    expect(hp(twice)[0]).toBe((fight("hunter", ["orc", "orc"], { level: 8 }).phase as BattlePhase).enemies[0]?.hp);
  });

  it("Cunning Strike: if it lands, the enemy may lose its next turn", () => {
    const s0 = fight("rogue", ["orc"], { level: 3 });
    const r = use(s0, "cunning_strike", seq(...HIT, d(11)));
    expect(keys(r)).toEqual(["battle.skill.use", "battle.hit", "battle.skill.stun", "battle.stunned"]);
    expect(r.state.phase).toMatchObject({ effects: { stunned: { 0: false } } });
    expect(keys(use(s0, "cunning_strike", seq(...HIT, d(10), MISS)))).toEqual(["battle.skill.use", "battle.hit", "battle.skill.stunFail", "battle.miss"]);
    expect(keys(use(s0, "cunning_strike", seq(MISS)))).toEqual(["battle.skill.use", "battle.miss", "battle.miss"]);
  });

  it("Uncanny Dodge halves the damage of the round and keeps the turn", () => {
    const s0 = fight("rogue", ["orc"], { level: 5 });
    const guarded = use(s0, "uncanny_dodge", never);
    const damage = (s: GameState) => s.character!.hp - step(s, { type: "attack" }, seq(MISS, ...HIT, 0)).state.character!.hp;
    expect(damage(guarded.state)).toBe(Math.round(damage(s0) / 2));
    expect(step(guarded.state, { type: "attack" }, seq(MISS)).state.phase).toMatchObject({ effects: { guarded: false } });
  });

  it("Evasion: nothing hits this round", () => {
    const evading = use(fight("rogue", ["orc", "wolf"], { level: 8 }), "evasion", never).state;
    expect(keys(use(evading, "uncanny_dodge", never))).toEqual(["error.alreadyEvading"]);
    const r = step(evading, { type: "attack" }, seq(MISS));
    expect(keys(r)).toEqual(["battle.miss", "battle.skill.evaded", "battle.skill.evaded"]);
    expect(r.state.phase).toMatchObject({ effects: { evading: false } });
  });
});
