import { describe, expect, it } from "vitest";
import { skillDice, skillsOf } from ".";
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
  it("every class but the mage has two", () => {
    for (const k of CLASS_KEYS) expect(skillsOf(createCharacter("Ada", k)), k).toHaveLength(k === "mage" ? 0 : 2);
  });

  it("grow with level", () => {
    expect(skillDice(createCharacter("Ada", "rogue"), "sneak_attack")).toEqual({ count: 3, sides: 6, bonus: 0 });
    expect(skillDice({ ...createCharacter("Ada", "rogue"), level: 4 }, "sneak_attack")?.bonus).toBe(6);
    expect(skillDice(createCharacter("Ada", "rogue"), "hide")).toBeNull();
  });

  it("Second Wind heals without playing a round, once", () => {
    const r = use(fight("warrior", ["orc"], { hp: 50 }), "second_wind", seq(0));
    expect(r.state.character?.hp).toBe(52);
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
