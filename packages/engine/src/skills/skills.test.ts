import { describe, expect, it } from "vitest";
import { NO_EFFECTS } from "../battle";
import { dice } from "../dice";
import { CLASS_KEYS, type ClassKey, type EnemyKey, SKILLS, SKILL_KEYS, type SkillKey, d, heroOf, inBattle, keysOf, never, seq, skillDice, skillsOf, step } from "../test/helpers";
import type { BattleEffects, BattlePhase, Character, GameState, Skill } from "../types";

const key = (level: number) => step(fighting(heroOf("warrior", level)), ATTACK, seq(d(19))).messages[0]?.key;

const params = (level: number) => step(fighting(heroOf("hunter", level), "troll"), END, seq(d(15), 0, 0, d(15), d(3), d(2))).messages[1]?.params;

const ATTACK = { type: "attack" } as const;
const END = { type: "endTurn" } as const;
const use = (skill: SkillKey, target?: number) => ({ type: "skill", skill, ...(target !== undefined && { target }) }) as const;
const battle = (s: GameState) => s.phase as BattlePhase;
const fighting = (hero: Character, enemies: EnemyKey | EnemyKey[] = "ogre", effects: Partial<BattleEffects> = {}) =>
  inBattle(enemies, hero, { effects: { ...NO_EFFECTS, ...effects } });

describe("learning", () => {
  it("each class gets its own, by level", () => {
    expect(skillsOf(heroOf("warrior", 1))).toEqual(["second_wind", "shove"]);
    expect(skillsOf(heroOf("warrior", 5))).toEqual(["second_wind", "shove", "action_surge", "improved_critical", "extra_attack"]);
    expect(skillsOf(heroOf("rogue", 3))).toEqual(["sneak_attack", "hide", "steady_aim"]);
    expect(skillsOf(heroOf("mage", 20))).toEqual([]);
    for (const k of SKILL_KEYS) for (const cls of Object.keys(SKILLS[k].classes ?? {})) expect(CLASS_KEYS, k).toContain(cls);
  });

  it("passive features and reactions can't be picked", () => {
    for (const k of SKILL_KEYS) {
      const { cost }: Skill = SKILLS[k];
      const cls = Object.keys(SKILLS[k].classes ?? {})[0];
      // Enemy-only passives (Pack Tactics) are no hero's.
      if ((cost !== "passive" && cost !== "reaction") || cls === undefined) continue;
      const s0 = fighting(heroOf(cls as ClassKey, 20));
      expect(step(s0, use(k), never), k).toMatchObject({ state: s0, messages: [{ key: "error.skillPassive" }] });
    }
  });

  it("not those of another class or a higher level", () => {
    expect(keysOf(step(fighting(heroOf("warrior", 1)), use("action_surge"), never))).toEqual(["error.unknownSkill"]);
    expect(keysOf(step(fighting(heroOf("warrior", 9)), use("hide"), never))).toEqual(["error.unknownSkill"]);
  });
});

describe("warrior", () => {
  it("Second Wind: 1d10 + level as a bonus action, twice per battle", () => {
    const s0 = fighting(heroOf("warrior", 3, { hp: 5 }));
    const r = step(s0, use("second_wind"), seq(0));
    expect(r.messages[0]).toMatchObject({ key: "battle.skill.heal", params: { hp: 4, dice: "1d10+3" } });
    expect(battle(r.state).budget).toMatchObject({ actions: 1, bonus: false });
    expect(keysOf(step(r.state, use("second_wind"), never))).toEqual(["error.noBonus"]);
    expect(keysOf(step(fighting(heroOf("warrior", 3, { hp: 5 }), "ogre", { used: { second_wind: 2 } }), use("second_wind"), never))).toEqual(["error.skillSpent"]);
    expect(keysOf(step(fighting(heroOf("warrior", 3)), use("second_wind"), never))).toEqual(["inventory.hpFull"]);
  });

  it("Action Surge: one more action this turn, once", () => {
    const spent = step(fighting(heroOf("warrior", 2)), ATTACK, seq(d(10))).state;
    const r = step(spent, use("action_surge"), never);
    expect(battle(r.state).budget).toMatchObject({ actions: 1, bonus: true });
    expect(battle(step(r.state, ATTACK, seq(d(10), d(2))).state).enemies[0]?.hp).toBe(68 - 14);
    expect(keysOf(step(r.state, use("action_surge"), never))).toEqual(["error.skillSpent"]);
  });

  it("Improved Critical: 19 crits from level 3", () => {
    expect([2, 3].map(key)).toEqual(["battle.hit", "battle.crit"]);
  });
});

describe("hunter", () => {
  it("Hunter's Mark: +1d6 on every hit; only moves when the marked enemy falls", () => {
    const s0 = fighting(heroOf("hunter", 1), ["ogre", "ogre"]);
    const marked = step(s0, use("hunters_mark", 1), never).state;
    expect(battle(marked)).toMatchObject({ effects: { marked: 1 }, budget: { actions: 1, bonus: false } });
    const r = step(marked, { ...ATTACK, target: 1 }, seq(d(10), 0.99));
    expect(r.messages[1]).toMatchObject({ key: "battle.skill.extra", params: { damage: 6, dice: "1d6" } });
    expect(keysOf(step(fighting(heroOf("hunter", 1), ["ogre", "ogre"], { marked: 1 }), use("hunters_mark", 0), never))).toEqual(["error.alreadyMarked"]);
    const dead = fighting(heroOf("hunter", 1), ["ogre", "ogre"], { marked: 1 });
    battle(dead).enemies[1]!.hp = 0;
    expect(battle(step(dead, use("hunters_mark", 0), never).state).effects.marked).toBe(0);
  });

  it("Colossus Slayer: +1d8 once per turn to an enemy already hurt", () => {
    const s0 = fighting(heroOf("hunter", 5));
    const first = step(s0, ATTACK, seq(d(10)));
    expect(keysOf(first)).toEqual(["battle.hit"]);
    const second = step(first.state, ATTACK, seq(d(10), 0.99));
    expect(second.messages[1]).toMatchObject({ params: { skill: { id: "colossus_slayer" }, damage: 8 } });
    expect(battle(second.state).budget.extra).toBe(false);
  });

  it("Horde Breaker: from level 2, once per turn, one more attack at another enemy, hit or miss", () => {
    const pair = ["ogre", "ogre"] as EnemyKey[];
    const r = step(fighting(heroOf("hunter", 5), pair), ATTACK, seq(d(1), d(1), d(1)));
    expect(keysOf(r)).toEqual(["battle.miss", "battle.skill.second", "battle.miss"]);
    expect(r.messages[1]).toMatchObject({ params: { skill: { id: "horde_breaker" }, target: { id: "ogre", number: 2 } } });
    expect(r.messages[2]).toMatchObject({ params: { target: { id: "ogre", number: 2 } } });
    expect(battle(r.state).budget).toMatchObject({ second: false, attacks: 1 });
    // Once per turn: the Extra Attack that follows brings no third one
    expect(keysOf(step(r.state, ATTACK, seq(d(1), d(1))))).not.toContain("battle.skill.second");
    // Not before level 2, nor with nobody else to hit
    expect(keysOf(step(fighting(heroOf("hunter", 1), pair), ATTACK, seq(d(2), d(2))))).not.toContain("battle.skill.second");
    expect(keysOf(step(fighting(heroOf("hunter", 5)), ATTACK, seq(d(2), d(2))))).not.toContain("battle.skill.second");
  });

  it("Multiattack Defense: after a hit, the same enemy attacks with disadvantage", () => {
    expect(params(7)).toMatchObject({ advantage: -1, roll: 3, other: 15 });
    expect(params(6)).toMatchObject({ advantage: 0 });
  });
});

describe("rogue", () => {
  it("Sneak Attack dice: one every two levels", () => {
    expect([1, 2, 3, 8, 10].map((level) => skillDice(heroOf("rogue", level), "sneak_attack")?.count)).toEqual([1, 1, 2, 4, 5]);
  });

  it("Hide: a check against 15; then advantage and Sneak Attack, which give the rogue away", () => {
    // From level 2, like D&D's Cunning Action. 15 whatever the enemies' spot: the rogue's +7 needs an 8.
    expect(keysOf(step(fighting(heroOf("rogue", 1)), use("hide"), never))).toEqual(["error.unknownSkill"]);
    const s0 = fighting(heroOf("rogue", 2), ["wolf", "ogre"]);
    const failed = step(s0, use("hide"), seq(d(7)));
    expect(keysOf(failed)).toEqual(["battle.skill.hideFail"]);
    expect(failed.messages[0]).toMatchObject({ params: { target: 15 } });
    expect(battle(failed.state)).toMatchObject({ effects: { hidden: false }, budget: { actions: 1, bonus: false } });
    const hidden = step(s0, use("hide"), seq(d(8))).state;
    expect(battle(hidden).effects).toMatchObject({ hidden: true, hideTotal: 15 });
    // 3 and 12: the best counts
    const r = step(hidden, ATTACK, seq(d(3), d(12), 0.99, d(2)));
    expect(r.messages[0]).toMatchObject({ key: "battle.hit", params: { roll: 12, other: 3, advantage: 1 } });
    expect(r.messages[1]).toMatchObject({ params: { skill: { id: "sneak_attack" }, damage: 6, dice: "1d6" } });
    expect(battle(r.state).effects.hidden).toBe(false);
  });

  it("no advantage, no Sneak Attack; a critical hit doubles its dice", () => {
    const plain = step(fighting(heroOf("rogue", 1)), ATTACK, seq(d(12)));
    expect(keysOf(plain)[0]).toBe("battle.hit");
    expect(keysOf(plain)).not.toContain("battle.skill.extra");
    const crit = step(fighting(heroOf("rogue", 3), "ogre", { hidden: true }), ATTACK, seq(d(20)));
    expect(crit.messages[1]).toMatchObject({ params: { dice: "4d6" } });
  });

  it("enemies look for a hidden rogue first, and attack with disadvantage if they don't find them", () => {
    const hidden = fighting(heroOf("rogue", 1), "ogre", { hidden: true, hideTotal: 15 });
    const r = step(hidden, END, seq(d(2), d(15), d(2)));
    expect(r.messages[0]).toMatchObject({ key: "battle.miss", params: { roll: 2, other: 15, advantage: -1 } });
    expect(battle(r.state).effects.hidden).toBe(true);
    // Its spot reaches the rogue's 15: found, it attacks as usual
    const found = step(hidden, END, seq(d(20), d(15), 0, 0));
    expect(found.messages[0]).toMatchObject({ key: "battle.found", params: { hero: { id: "ogre" }, roll: 20, target: 15 } });
    expect(found.messages[1]).toMatchObject({ params: { roll: 15, advantage: 0 } });
    expect(battle(found.state).effects).toMatchObject({ hidden: false, hideTotal: 0 });
  });

  it("Steady Aim: sure advantage, only this turn and with an attack left", () => {
    const s0 = fighting(heroOf("rogue", 3));
    const aiming = step(s0, use("steady_aim"), never).state;
    expect(step(aiming, ATTACK, seq(d(12))).messages[0]).toMatchObject({ params: { advantage: 1 } });
    expect(battle(step(aiming, END, seq(d(2))).state).effects.aiming).toBe(false);
    const attacked = step(s0, ATTACK, seq(d(12))).state;
    expect(keysOf(step(attacked, use("steady_aim"), never))).toEqual(["error.nothingToAim"]);
  });

  it("Uncanny Dodge: half of the first hit, by itself, once per round", () => {
    const s0 = fighting({ ...heroOf("rogue", 5), weapon: { id: "test", type: "weapon" as const, damage: dice(1, 4) } }, ["ogre", "ogre"]);
    const r = step(s0, END, seq(d(15), 0, 0));
    expect(keysOf(r).slice(0, 2)).toEqual(["battle.skill.dodge", "battle.hit"]);
    expect(r.messages[1]?.params).toMatchObject({ damage: 3, diceRoll: 6 });
    expect(keysOf(r).filter((k) => k === "battle.skill.dodge")).toHaveLength(1);
    const off = step(s0, { type: "toggleReactions" }, never);
    expect(keysOf(off)).toEqual(["battle.reactions.off"]);
    expect(keysOf(step(off.state, END, seq(d(15), 0, 0)))).not.toContain("battle.skill.dodge");
  });
});
