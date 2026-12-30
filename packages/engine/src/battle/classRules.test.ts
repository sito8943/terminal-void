import { describe, expect, it } from "vitest";
import { dice, flat } from "../dice";
import { createEngine } from "../engine";
import type { GameData } from "../game-data";
import type { AimTarget } from "../effects/types";
import { d, heroOf, inBattle, keysOf, never, seq, TERMINAL_VOID } from "../test/helpers";
import type { BattlePhase, Character, Enemy, GameState, Skill, Effect, Spell } from "../types";
import { FULL_BUDGET, NO_EFFECTS } from "./constants";

// The rules of D&D's classes that a skill or a spell can say: each one with a made-up class, on ogres that do 4.

const SCORES = { str: 10, dex: 14, con: 10, int: 16, wis: 12, cha: 18 };
const skill = (id: string, cost: Skill["cost"], effects: Effect[], more: Partial<Skill> = {}): Skill => ({ id, classes: { mage: 1 }, cost, effects, ...more });
const spell = (id: string, more: Partial<Spell>): Spell => ({ id, classes: { mage: 1 }, cost: 0, effects: [], ...more });

const byId = <T extends { id: string }>(rows: T[]): Record<string, T> => Object.fromEntries(rows.map((row) => [row.id, row]));

const game = (skills: Skill[], spells: Spell[] = [], more: Partial<GameData> = {}): GameData => ({
  ...TERMINAL_VOID,
  stats: { str: {}, dex: {}, con: {}, int: {}, wis: {}, cha: {} } as unknown as GameData["stats"],
  rules: { ...TERMINAL_VOID.rules, concentration: { save: "con" }, cantripLevels: [5] },
  skills: byId(skills),
  spells: byId(spells),
  damageTypes: { physical: {}, fire: {}, necrotic: {} },
  ...more,
});

const battle = (s: GameState) => s.phase as BattlePhase;
const foeHp = (s: GameState, i = 0) => battle(s).enemies[i]?.hp;
const CLUB = { bonus: 5, damage: flat(4), damageType: "physical", count: 1 };
const HARMLESS = { bonus: -30, damage: flat(1), count: 1 };

function facing(hero: Partial<Character> = {}, { count = 1, foe = {}, ...phase }: Partial<BattlePhase> & { count?: number; foe?: Partial<Enemy> } = {}): GameState {
  const base = heroOf("mage", hero.level ?? 1);
  const c = { ...base, inventory: [], mp: 20, hp: 30, ...hero, stats: { ...base.stats, hitDie: 100, mainStat: "int", stats: SCORES } };
  const s = inBattle(Array.from({ length: count }, () => "ogre" as const), c, phase);
  const enemies = battle(s).enemies.map((e) => ({ ...e, hp: 40, maxHp: 40, ac: 12, attack: CLUB, ...foe }));
  return { ...s, phase: { ...battle(s), enemies } };
}

const ATTACK = { type: "attack", target: 0 } as const;
const END = { type: "endTurn" } as const;
const cast = (id: string, target = 0) => ({ type: "cast", spell: id, target }) as const;
const use = (id: string) => ({ type: "skill", skill: id }) as const;
const aimed = (id: string, target: AimTarget = 0) => ({ type: "skill", skill: id, target }) as const;

/** The hero keeps a die of "word". */
const inspired = (foe: Partial<Enemy>) => facing({}, { foe, effects: { ...NO_EFFECTS, inspired: { by: { ref: "skill", id: "word" }, dice: dice(1, 6) } } });
/** The hero has this condition. */
const under = (condition: string) => facing({}, { effects: { ...NO_EFFECTS, heroConditions: [condition] } });
/** A number a message says. */
const numberIn = (message: { params: object } | undefined, key: string): number => Number(Object.entries(message?.params ?? {}).find(([name]) => name === key)?.[1]);

const hex = spell("hex", { cost: 2, bonusAction: true, concentration: true, repeats: true, effects: [{ do: "mark", dice: flat(3), damageType: "necrotic", spells: true }] });
const blast = spell("blast", { effects: [{ do: "damage", dice: flat(5), damageType: "fire", roll: "attack" }] });

describe("concentration", () => {
  const guard = spell("guard", { cost: 5, concentration: true, effects: [{ do: "damage", to: "enemies", dice: flat(8), damageType: "fire", save: "wis" }, { do: "damage", to: "enemies", when: "turnEnd", dice: flat(8), damageType: "fire", save: "wis" }] });
  const storm = spell("storm", { cost: 5, concentration: true, repeats: true, effects: [{ do: "damage", to: "enemies", dice: flat(6), damageType: "fire", save: "dex" }] });
  const { step, spellCost } = createEngine(game([], [hex, blast, guard, storm]));

  it("a mark costs MP and the bonus action, and its damage lands on weapon hits and attack spells", () => {
    const r = step(facing(), cast("hex"), never);
    expect(r.messages[0]).toMatchObject({ key: "battle.spell.mark", params: { spell: { ref: "spell", id: "hex" } } });
    expect(r.state.character?.mp).toBe(18);
    expect(battle(r.state)).toMatchObject({ budget: { bonus: false, actions: 1 }, effects: { concentration: "hex", marked: 0 } });
    const hit = step(r.state, cast("blast"), seq(d(15), 0));
    expect(hit.messages[1]).toMatchObject({ key: "battle.skill.extra", params: { skill: { ref: "spell", id: "hex" }, damage: 3 } });
    expect(foeHp(hit.state)).toBe(32);
  });

  it("the mark can't leave a standing enemy, and moves for free when it falls", () => {
    const up = facing({}, { count: 2, effects: { ...NO_EFFECTS, concentration: "hex", marked: 0 } });
    expect(keysOf(step(up, cast("hex", 1), never))).toEqual(["error.alreadyMarked"]);
    const fallen = { ...up, phase: { ...battle(up), enemies: battle(up).enemies.map((e, i) => (i === 0 ? { ...e, hp: 0 } : e)) } };
    expect(spellCost(battle(fallen), "hex")).toBe(0);
    const r = step(fallen, cast("hex", 1), never);
    expect(r.state.character?.mp).toBe(20);
    expect(battle(r.state).effects.marked).toBe(1);
  });

  it("another spell ends the one before, with its mark", () => {
    const r = step(facing({}, { effects: { ...NO_EFFECTS, concentration: "hex", marked: 0 } }), cast("storm"), seq(d(1)));
    expect(keysOf(r)[0]).toBe("battle.concentration.end");
    expect(battle(r.state).effects).toMatchObject({ concentration: "storm", marked: null });
  });

  it("a hurt hero saves to keep it; no save when nothing hurts them", () => {
    const up = facing({}, { effects: { ...NO_EFFECTS, concentration: "storm" } });
    const kept = step(up, END, seq(d(15), d(15)));
    expect(kept.messages.find((m) => m.key === "battle.concentration.stays")).toMatchObject({ params: { dc: 10, roll: 15 } });
    expect(battle(kept.state).effects.concentration).toBe("storm");
    const lost = step(up, END, seq(d(15), d(2)));
    expect(keysOf(lost)).toContain("battle.concentration.end");
    expect(battle(lost.state).effects.concentration).toBeNull();
    const safe = step(facing({}, { foe: { attack: HARMLESS }, effects: { ...NO_EFFECTS, concentration: "storm" } }), END, seq(d(2)));
    expect(battle(safe.state).effects.concentration).toBe("storm");
  });

  it("a spell that repeats costs its action, and no MP", () => {
    const first = step(facing({}, { foe: { attack: HARMLESS } }), cast("storm"), seq(d(1)));
    expect(first.state.character?.mp).toBe(15);
    const again = step(step(first.state, END, seq(d(2))).state, cast("storm"), seq(d(1)));
    expect(again.state.character?.mp).toBe(15);
    expect(foeHp(again.state)).toBe(28);
  });

  it("a spell that lingers hurts each enemy at the end of its turn", () => {
    const first = step(facing({}, { count: 2, foe: { attack: HARMLESS } }), cast("guard"), seq(d(1)));
    const r = step(first.state, END, seq(d(2)));
    expect(keysOf(r).filter((key) => key === "battle.spell.lingers")).toHaveLength(2);
    expect([foeHp(r.state, 0), foeHp(r.state, 1)]).toEqual([24, 24]);
  });

  it("takes the condition it left with it, and leaves the same one from something else", () => {
    const slumber = spell("slumber", { cost: 1, concentration: true, effects: [{ do: "condition", to: "enemies", condition: "slowed", save: "wis" }] });
    const own = createEngine(game([], [slumber, storm], { conditions: { slowed: { id: "slowed", ownAttacks: "disadvantage" } } }));
    const already = facing({}, { count: 2, effects: { ...NO_EFFECTS, conditions: { 1: ["slowed"] }, enemySaves: { 1: { slowed: { turns: 0 } } } } });
    const down = own.step({ ...already, phase: { ...battle(already), budget: { ...FULL_BUDGET, actions: 2 } } }, cast("slumber"), seq(d(1)));
    expect(battle(down.state).effects.conditions).toEqual({ 0: ["slowed"], 1: ["slowed"] });
    const other = own.step(down.state, cast("storm"), seq(d(1), d(1)));
    expect(battle(other.state).effects.conditions).toEqual({ 0: [], 1: ["slowed"] });
  });
});

describe("a spell after a hit (Divine Smite)", () => {
  const smite = spell("smite", { cost: 2, bonusAction: true, afterHit: "melee", effects: [{ do: "damage", dice: dice(2, 8), damageType: "fire" }] });
  const { step, spellError } = createEngine(game([], [smite]));

  it("needs a melee hit of this turn", () => {
    expect(keysOf(step(facing(), cast("smite"), never))).toEqual(["error.noHit"]);
    const missed = step(facing(), ATTACK, seq(d(2)));
    expect(keysOf(missed)).not.toContain("battle.hit");
    const bow = { id: "bow", type: "weapon" as const, damage: flat(4), ranged: true };
    const far = step(facing({ weapon: bow }, { budget: { ...FULL_BUDGET, actions: 2 } }), ATTACK, seq(d(15)));
    expect(keysOf(step(far.state, cast("smite"), never))).toEqual(["error.noHit"]);
  });

  it("lands without a roll on the enemy that was hit, whoever is named, with twice the dice after a critical", () => {
    const hit = step(facing({}, { count: 2 }), { type: "attack", target: 1 }, seq(d(15)));
    expect(spellError(hit.state.character!, battle(hit.state), "smite", -1)).toBeNull();
    const plain = step(hit.state, cast("smite", 0), seq(0));
    expect(plain.messages[0]).toMatchObject({ key: "battle.spell.hit", params: { dice: "2d8", damage: 2 } });
    expect(foeHp(plain.state, 0)).toBe(40);
    const crit = step(facing(), ATTACK, seq(d(20)));
    expect(step(crit.state, cast("smite"), seq(0)).messages[0]).toMatchObject({ params: { dice: "4d8" } });
  });
});

describe("spells that grow with their caster", () => {
  const beams = spell("beams", { cantrip: "hits", effects: [{ do: "damage", dice: dice(1, 10), roll: "attack" }] });
  const word = spell("word", { effects: [{ do: "heal", to: "ally", dice: dice(2, 4), stat: "main" }] });
  const agony = skill("agony", "passive", [{ do: "damage", when: "hit", spell: "beams", stat: "cha" }]);
  const flame = spell("flame", { effects: [{ do: "damage", dice: flat(8), save: "dex", onSave: "none" }] });
  const bolt = spell("bolt", { effects: [{ do: "damage", dice: flat(5), roll: "attack" }, { do: "condition", when: "hit", condition: "lit" }] });
  const conditions = { lit: { id: "lit", attacksAgainst: "advantage", ends: ["attacked", { turns: 2 }] } } as const;
  const { step, spellDice, spellHits } = createEngine(game([agony], [beams, word, flame, bolt], { conditions }));

  it("a cantrip gets more hits, and the modifiers of its caster", () => {
    const [low, high] = [facing().character!, facing({ level: 5 }).character!];
    expect([spellHits(low, "beams"), spellHits(high, "beams")]).toEqual([1, 2]);
    expect(spellDice(high, "beams")).toEqual(dice(1, 10, 4));
    expect(spellDice(low, "word")).toEqual(dice(2, 4, 3));
  });

  it("a save may leave nothing", () => {
    const r = step(facing(), cast("flame"), seq(d(20)));
    expect(keysOf(r)).toContain("battle.spell.saved");
    expect(foeHp(r.state)).toBe(40);
  });

  it("a hit may leave a condition, until the next attack", () => {
    const lit = step(facing({}, { budget: { ...FULL_BUDGET, actions: 2 } }), cast("bolt"), seq(d(15)));
    expect(keysOf(lit)).toEqual(["battle.spell.strike", "battle.condition.start"]);
    const next = step(lit.state, ATTACK, seq(d(5), d(15)));
    expect(next.messages[0]).toMatchObject({ key: "battle.hit", params: { roll: 15, advantage: 1 } });
    expect(battle(next.state).effects.conditions[0]).toEqual([]);
  });
});

describe("uses", () => {
  const word = skill("word", "bonus", [{ do: "roll", dice: dice(1, 6), byLevel: { "5": dice(1, 8) } }], { uses: { stat: "cha" } });
  const cut = skill("cut", "reaction", [{ do: "roll", when: "hurt", dice: dice(1, 6) }], { sharesUses: "word" });
  const quick = skill("quick", "free", [{ do: "moreActions", spell: "bonus" }], { uses: { perLevel: 1 }, spends: 2 });
  const hands = skill("hands", "bonus", [{ do: "heal", points: true }], { uses: { perLevel: 5 } });
  const life = skill("life", "action", [{ do: "heal", perLevel: 5, stat: "wis", upTo: 0.5 }]);
  const { step, skillUsesLeft, skillUses, armorClass } = createEngine(game([word, cut, quick, hands, life]));

  it("grow with a stat or the level, are shared, and may be spent by two", () => {
    const s = facing({ level: 4 }, { effects: { ...NO_EFFECTS, used: { word: 1 } } });
    const left = (key: string) => skillUsesLeft(s.character!, battle(s), key);
    expect([left("word"), left("cut"), left("quick"), left("hands")]).toEqual([3, 3, 2, 20]);
    expect(skillUses(s.character!, "quick")).toBe(2);
    // Just enough to hit, so the words can make it miss.
    const r = step(s, END, seq(d(armorClass(s.character!) - CLUB.bonus), 0.99));
    expect(battle(r.state).effects.used).toEqual({ word: 2 });
  });

  it("a pool heals what is missing, while it lasts", () => {
    const max = createEngine(game([])).maxHp(facing({ level: 2 }).character!.stats, 2);
    const r = step(facing({ level: 2, hp: max - 7 }), use("hands"), never);
    expect(r.state.character?.hp).toBe(max);
    expect(battle(r.state).effects.used).toEqual({ hands: 7 });
    const rest = step(facing({ level: 2, hp: 1 }, { effects: { ...NO_EFFECTS, used: { hands: 7 } } }), use("hands"), never);
    expect(rest.state.character?.hp).toBe(4);
  });

  it("healing may stop at half of the HP", () => {
    const max = createEngine(game([])).maxHp(facing().character!.stats, 1);
    const half = Math.floor(max / 2);
    expect(step(facing({ hp: half - 2 }), use("life"), seq(d(1))).state.character?.hp).toBeLessThanOrEqual(half);
    expect(step(facing({ hp: 1 }, { foe: { attack: HARMLESS } }), use("life"), seq(d(2))).messages[0]).toMatchObject({ key: "battle.skill.heal", params: { hp: 6 } });
    expect(keysOf(step(facing({ hp: half }), use("life"), never))).toEqual(["error.notHurtEnough"]);
  });
});

describe("a die for a failed d20 (Bardic Inspiration)", () => {
  const word = skill("word", "bonus", [{ do: "roll", dice: dice(1, 6) }]);
  const { step } = createEngine(game([word]));

  it("turns a miss into a hit, once", () => {
    const given = step(facing(), use("word"), never);
    expect(battle(given.state).effects.inspired).toEqual({ by: { ref: "skill", id: "word" }, dice: dice(1, 6) });
    const r = step(inspired({ ac: 18 }), ATTACK, seq(d(10), 0.99));
    expect(r.messages.slice(0, 2)).toMatchObject([{ key: "battle.skill.inspired", params: { more: 6 } }, { key: "battle.hit" }]);
    expect(battle(r.state).effects.inspired).toBeNull();
  });

  it("is kept when it can't help: too far, a hit, or a fumble", () => {
    for (const [ac, roll] of [[30, 10], [12, 15], [6, 1]] as const) {
      const r = step(inspired({ ac, attack: HARMLESS }), ATTACK, seq(d(roll), 0));
      expect(keysOf(r)).not.toContain("battle.skill.inspired");
      expect(battle(r.state).effects.inspired).not.toBeNull();
    }
  });
});

describe("shapeshift and temporary HP", () => {
  const shape = skill("shape", "bonus", [{ do: "shapeshift", forms: { "1": "rat", "5": "ogre" }, perLevel: 3 }], { uses: 1 });
  const feast = skill("feast", "passive", [{ do: "heal", when: "kill", stat: "cha", perLevel: 1, temporary: true }]);
  const { step } = createEngine(game([shape, feast], [blast]));
  const beast = TERMINAL_VOID.enemies.ogre!;

  it("gives the beast's armor and attack, takes the spells, and is left for free", () => {
    const r = step(facing({ level: 5 }), use("shape"), never);
    expect(battle(r.state).effects).toMatchObject({ form: "ogre", tempHp: 15 });
    expect(keysOf(step(r.state, cast("blast"), never))).toEqual(["error.inForm"]);
    const hit = step(r.state, ATTACK, seq(d(15), 0));
    expect(hit.messages[0]).toMatchObject({ key: "battle.hit", params: { bonus: beast.attack.bonus } });
    const struck = step(r.state, END, seq(d(15)));
    expect(struck.messages.find((m) => m.key === "battle.hit" || m.key === "battle.miss")).toMatchObject({ params: { ac: beast.ac } });
    const back = step({ ...r.state, phase: { ...battle(r.state), budget: FULL_BUDGET } }, use("shape"), never);
    expect(battle(back.state).effects.form).toBeNull();
  });

  it("temporary HP go first and don't add up", () => {
    const s = facing({}, { effects: { ...NO_EFFECTS, tempHp: 3 } });
    const r = step(s, END, seq(d(15)));
    expect(r.state.character?.hp).toBe(29);
    expect(battle(r.state).effects.tempHp).toBe(0);
    const weak = facing({}, { count: 2, foe: { hp: 1 }, effects: { ...NO_EFFECTS, tempHp: 4 } });
    expect(battle(step(weak, ATTACK, seq(d(15))).state).effects.tempHp).toBe(5);
    const more = facing({}, { count: 2, foe: { hp: 1 }, effects: { ...NO_EFFECTS, tempHp: 9 } });
    expect(battle(step(more, ATTACK, seq(d(15))).state).effects.tempHp).toBe(9);
  });
});

describe("a monk's body", () => {
  const arts = skill("arts", "bonus", [{ do: "moreAttacks", count: 1, damage: flat(1), byLevel: { "5": flat(9) }, damageType: "physical" }]);
  const skin = skill("skin", "passive", [{ do: "armor", base: 10, stats: ["dex", "wis"] }]);
  const deflect = skill("deflect", "reaction", [{ do: "lessDamage", dice: flat(1), stat: "dex", types: ["physical"] }]);
  const { step, armorClass } = createEngine(game([arts, skin, deflect]));

  it("unarmed strikes have their own dice, after the weapon", () => {
    const s = facing({ level: 5, weapon: { id: "axe", type: "weapon", damage: flat(20) } });
    const armed = step(step(s, use("arts"), never).state, ATTACK, seq(d(15)));
    expect(armed.messages[0]).toMatchObject({ params: { diceRoll: 20 } });
    const fist = step(armed.state, ATTACK, seq(d(15)));
    expect(fist.messages[0]).toMatchObject({ key: "battle.hit", params: { diceRoll: 9 } });
  });

  it("armor of its own, only when it is better", () => {
    const c = facing().character!;
    expect(armorClass({ ...c, stats: { ...c.stats, armor: [[1, 0]] } })).toBe(13);
    expect(armorClass({ ...c, stats: { ...c.stats, armor: [[1, 18]] } })).toBeGreaterThanOrEqual(18);
  });

  it("takes a roll off a hit of the right type, once a round", () => {
    const r = step(facing({}, { count: 2 }), END, seq(d(19)));
    expect(keysOf(r).filter((key) => key === "battle.skill.deflect")).toHaveLength(1);
    expect(r.state.character?.hp).toBe(30 - 1 - 4);
    const burns = step(facing({}, { foe: { attack: { ...CLUB, damageType: "fire" } } }), END, seq(d(19)));
    expect(keysOf(burns)).not.toContain("battle.skill.deflect");
  });
});

describe("a skill that hurts (Divine Spark)", () => {
  const harm = { do: "damage", dice: flat(5), byLevel: { "5": flat(9) }, perLevel: 1, stat: "wis", damageType: "fire", save: "con", dcStat: "wis" } as const;
  const spark = skill("spark", "action", [{ do: "heal", dice: flat(5) }], { uses: 2 });
  const hurts = skill("hurts", "action", [harm], { sharesUses: "spark" });
  const strict = skill("strict", "action", [{ ...harm, onSave: "none" }]);
  const { step, skillDice, skillUsesLeft } = createEngine(game([spark, hurts, strict]));

  it("the enemy saves for half, with the uses of the other skill", () => {
    // 5 + level 1 + WIS 1, against 8 + WIS 1 + proficiency 2.
    const r = step(facing({}, { count: 2 }), aimed("hurts", 1), seq(d(2)));
    expect(keysOf(r).slice(0, 2)).toEqual(["battle.skill.harm", "battle.spell.burst"]);
    expect(r.messages[1]).toMatchObject({ params: { dc: 11, damage: 7 } });
    expect([foeHp(r.state, 0), foeHp(r.state, 1)]).toEqual([40, 33]);
    expect(skillUsesLeft(r.state.character!, battle(r.state), "spark")).toBe(1);
    expect(foeHp(step(facing(), aimed("hurts"), seq(d(20))).state)).toBe(37);
    expect(skillDice(facing({ level: 5 }).character!, "hurts")).toMatchObject({ bonus: 15 });
  });

  it("or for nothing, against the defenses of its type", () => {
    expect(foeHp(step(facing(), aimed("strict"), seq(d(20))).state)).toBe(40);
    expect(foeHp(step(facing({}, { foe: { immune: ["fire"] } }), aimed("hurts"), seq(d(2))).state)).toBe(40);
  });

  it("bringing down the last enemy wins the battle", () => {
    const r = step(facing({}, { foe: { hp: 3 } }), aimed("hurts"), seq(d(2)));
    expect(keysOf(r)).toContain("battle.victory");
    expect(r.state.phase.kind).not.toBe("battle");
  });
});

describe("a skill whose effects are for different targets (Divine Spark)", () => {
  const harm = { do: "damage", to: "enemy", dice: flat(5), damageType: "fire", save: "con", dcStat: "wis" } as const;
  const both = skill("spark", "action", [{ do: "heal", to: "ally", dice: flat(5) }, harm], { uses: 2 });
  const mend = skill("mend", "bonus", [{ do: "heal", to: "ally", dice: flat(5) }]);
  const storm = skill("storm", "bonus", [{ ...harm, to: "enemies" }, { do: "roll", gives: "advantage" }]);
  const { step, skillAims, skillError } = createEngine(game([both, mend, storm]));

  it("does only what is for the one it is used on", () => {
    const hurt = facing({ hp: 10 }, { count: 2 });
    const own = step(hurt, aimed("spark", "hero"), seq());
    expect([own.state.character!.hp, foeHp(own.state, 0), foeHp(own.state, 1)]).toEqual([15, 40, 40]);
    const other = step(hurt, aimed("spark", 1), seq(d(2)));
    expect([other.state.character!.hp, foeHp(other.state, 0), foeHp(other.state, 1)]).toEqual([10, 40, 35]);
  });

  it("without a target it goes for the first enemy, or the hero when it has nothing for enemies", () => {
    expect(foeHp(step(facing({ hp: 10 }), use("spark"), seq(d(2))).state)).toBe(35);
    expect(step(facing({ hp: 10 }), use("mend"), seq()).state.character!.hp).toBe(15);
  });

  it("says who can be picked, and refuses who can't", () => {
    expect([skillAims("spark"), skillAims("mend"), skillAims("storm")]).toEqual([{ ally: true, enemy: true }, { ally: true, enemy: false }, { ally: false, enemy: false }]);
    const { character: c, phase } = facing({ hp: 100 });
    const now = phase as Extract<typeof phase, { kind: "battle" }>;
    expect(skillError(c!, now, "spark", "hero")).toMatchObject({ key: "inventory.hpFull" });
    expect(skillError(c!, now, "spark", 0)).toBeNull();
    expect(skillError(c!, now, "spark", 5)).toMatchObject({ key: "error.noTarget" });
    expect(skillError(c!, now, "mend", 0)).toMatchObject({ key: "error.noTarget" });
  });

  it("an effect for all enemies hurts each one standing, and one for its user always happens", () => {
    const r = step(facing({}, { count: 2 }), use("storm"), seq(d(2), d(20)));
    expect([foeHp(r.state, 0), foeHp(r.state, 1)]).toEqual([35, 38]);
    expect(battle(r.state).effects.aiming).toBe(true);
  });

  it("an enemy that has it heals itself when hurt, and else hurts the hero, who saves", () => {
    const by = (hp: number) => step(facing({}, { foe: { hp, maxHp: 40, skills: ["spark"], attack: { bonus: -20, count: 1, damage: flat(1) } } }), { type: "endTurn" }, seq(d(2)));
    const healed = by(20);
    expect(foeHp(healed.state)).toBe(25);
    expect(healed.state.character!.hp).toBe(facing().character!.hp);
    const hurt = by(40);
    expect(keysOf(hurt)).toContain("battle.skill.harm");
    expect(hurt.state.character!.hp).toBe(facing().character!.hp - 5);
  });
});

describe("extra damage against some types of enemy", () => {
  const more = [{ damage: dice(1, 8), damageType: "fire", against: ["undead"] }];
  const smite = spell("smite", { cost: 2, bonusAction: true, afterHit: "melee", effects: [{ do: "damage", dice: dice(2, 8), damageType: "fire", extraDamage: more }] });
  const { step } = createEngine(game([], [smite], { enemyTypes: { undead: {}, beast: {} } }));
  const smiting = (type: string | undefined, roll: number) => step(step(facing({}, { foe: { ...(type && { type }) } }), ATTACK, seq(d(roll))).state, cast("smite"), seq(0));

  it("comes only against them, twice the dice after a critical", () => {
    expect(smiting("undead", 15).messages[1]).toMatchObject({ key: "battle.extra", params: { dice: "1d8", damageType: { id: "fire" } } });
    expect(smiting("undead", 20).messages[1]).toMatchObject({ key: "battle.extra", params: { dice: "2d8" } });
    for (const type of ["beast", undefined]) expect(keysOf(smiting(type, 15))).not.toContain("battle.extra");
  });

  it("never against the hero, and from a weapon too", () => {
    const attack = { ...CLUB, extraDamage: [{ damage: flat(5), damageType: "fire", against: ["undead"] }] };
    expect(step(facing({}, { foe: { attack } }), END, seq(d(15))).state.character?.hp).toBe(26);
    const mace = { id: "mace", type: "weapon" as const, damage: flat(4), extraDamage: attack.extraDamage };
    expect(keysOf(step(facing({ weapon: mace }, { foe: { type: "undead" } }), ATTACK, seq(d(15))))).toContain("battle.extra");
    expect(keysOf(step(facing({ weapon: mace }), ATTACK, seq(d(15))))).not.toContain("battle.extra");
  });
});

describe("a hit sent back (Deflect Attacks)", () => {
  const BACK = "battle.skill.sendBack";
  const sendsBack = { dice: flat(6), byLevel: { "5": flat(9) }, stat: "dex", save: "dex", dcStat: "wis", spends: "flurry" } as const;
  const flurry = skill("flurry", "bonus", [{ do: "moreAttacks", count: 2 }], { uses: 1 });
  const deflect = skill("deflect", "reaction", [{ do: "lessDamage", dice: flat(4), types: ["physical"], sendsBack }]);
  const { step } = createEngine(game([flurry, deflect]));

  it("with nothing left of the hit, its attacker saves or takes the dice, for a use of another skill", () => {
    const r = step(facing(), END, seq(d(15), d(2)));
    expect(keysOf(r).slice(0, 4)).toEqual(["battle.skill.deflect", "battle.hit", "battle.skill.sendBack", "battle.spell.burst"]);
    // 8 + WIS 1 + proficiency 2.
    expect(r.messages[3]).toMatchObject({ params: { dc: 11, damage: 8 } });
    expect(r.state.character?.hp).toBe(30);
    expect(foeHp(r.state)).toBe(32);
    expect(battle(r.state).effects.used).toMatchObject({ flurry: 1 });
    expect(foeHp(step(facing({ level: 5 }), END, seq(d(15), d(2))).state)).toBe(29);
  });

  it("a save leaves nothing, and still costs the use", () => {
    const r = step(facing(), END, seq(d(15), d(20)));
    expect(keysOf(r)).toContain("battle.spell.saved");
    expect(foeHp(r.state)).toBe(40);
    expect(battle(r.state).effects.used).toMatchObject({ flurry: 1 });
  });

  it("not without a use left, nor when some of the damage gets through", () => {
    const spent = step(facing({}, { effects: { ...NO_EFFECTS, used: { flurry: 1 } } }), END, seq(d(15)));
    expect(keysOf(spent)).toContain("battle.skill.deflect");
    expect(keysOf(spent)).not.toContain(BACK);
    expect(keysOf(step(facing({}, { foe: { attack: { ...CLUB, damage: flat(5) } } }), END, seq(d(15))))).not.toContain(BACK);
    const venom = step(facing({}, { foe: { attack: { ...CLUB, extraDamage: [{ damage: flat(3), damageType: "necrotic" }] } } }), END, seq(d(15)));
    expect(venom.state.character?.hp).toBe(27);
    expect(keysOf(venom)).not.toContain(BACK);
  });

  it("an enemy it brings down attacks no more", () => {
    const r = step(facing({}, { foe: { hp: 5, attack: { ...CLUB, count: 2 } } }), END, seq(d(15), d(2)));
    expect(keysOf(r)).toContain("battle.victory");
    expect(keysOf(r).filter((key) => key === "battle.hit" || key === "battle.miss")).toHaveLength(1);
  });
});

describe("conditions of the hero's own magic", () => {
  const conditions = { sacred: { id: "sacred", attackStat: "cha" }, innate: { id: "innate", spellAttacks: "advantage", spellDc: 1 } } as const;
  const burst = spell("burst", { effects: [{ do: "damage", to: "enemies", dice: flat(4), save: "dex" }] });
  const { step } = createEngine(game([], [blast, burst], { conditions }));

  it("add a stat to weapon attacks, or better the spells", () => {
    const bonusOf = (s: GameState) => numberIn(step(s, ATTACK, seq(d(15))).messages[0], "bonus");
    expect(bonusOf(under("sacred")) - bonusOf(facing())).toBe(4);
    expect(step(under("innate"), cast("blast"), seq(d(3), d(15))).messages[0]).toMatchObject({ params: { advantage: 1, roll: 15 } });
    const dcOf = (s: GameState) => numberIn(step(s, cast("burst"), seq(d(3))).messages[1], "dc");
    expect(dcOf(under("innate")) - dcOf(facing())).toBe(1);
  });
});

describe("a quickened spell", () => {
  const quick = skill("quick", "free", [{ do: "moreActions", spell: "bonus" }]);
  const burst = spell("burst", { cost: 2, effects: [{ do: "damage", to: "enemies", dice: flat(4), save: "dex" }] });
  const { step } = createEngine(game([quick], [blast, burst]));

  it("takes the bonus action, and leaves the action for any other spell", () => {
    const ready = step(facing(), use("quick"), never);
    const cast1 = step(ready.state, cast("burst"), seq(d(3)));
    expect(battle(cast1.state).budget).toMatchObject({ actions: 1, bonus: false, quickened: false });
    expect(keysOf(step(cast1.state, cast("burst"), seq(d(3))))).toContain("battle.spell.burst");
    expect(keysOf(step(cast1.state, cast("blast"), seq(d(15))))).toContain("battle.spell.strike");
  });

  it("goes after a spell that cost MP too", () => {
    const after = step(facing({}, { budget: { ...FULL_BUDGET, actions: 2 } }), cast("burst"), seq(d(3)));
    const second = step(step(after.state, use("quick"), never).state, cast("burst"), seq(d(3)));
    expect(keysOf(second)).toContain("battle.spell.burst");
    expect(battle(second.state).budget).toMatchObject({ actions: 1, bonus: false });
  });

  it("a spell needs only its action, or the bonus one, and its MP", () => {
    const cast1 = step(step(facing(), use("quick"), never).state, cast("burst"), seq(d(3)));
    const poor = { ...cast1.state, character: { ...cast1.state.character!, mp: 1 } };
    expect(keysOf(step(poor, cast("burst"), never))).toEqual(["error.notEnoughMana"]);
  });
});
