import { describe, expect, it } from "vitest";
import { dice, flat } from "../dice";
import { createEngine } from "../engine";
import type { GameData } from "../game-data";
import { d, heroOf, inBattle, keysOf, seq, TERMINAL_VOID } from "../test/helpers";
import type { BattlePhase, Character, Effect, Enemy, GameState, Skill, Spell } from "../types";
import type { AimTarget } from "./types";

// Skills and spells say what they do with the same effects: each test uses one on ogres that miss.

const skill = (id: string, effects: Effect[], more: Partial<Skill> = {}): Skill => ({ id, classes: { mage: 1 }, cost: "action", effects, ...more });
const spell = (id: string, effects: Effect[], more: Partial<Spell> = {}): Spell => ({ id, classes: { mage: 1 }, cost: 0, effects, ...more });
const byId = <T extends { id: string }>(rows: T[]): Record<string, T> => Object.fromEntries(rows.map((row) => [row.id, row]));

const game = (skills: Skill[], spells: Spell[] = [], more: Partial<GameData> = {}): GameData => ({
  ...TERMINAL_VOID,
  stats: { str: {}, dex: {}, con: {}, int: {}, wis: {}, cha: {} } as unknown as GameData["stats"],
  rules: { ...TERMINAL_VOID.rules, concentration: { save: "con" } },
  conditions: { ...TERMINAL_VOID.conditions, blessed: { id: "blessed" } },
  skills: byId(skills),
  spells: byId(spells),
  damageTypes: { physical: {}, fire: {} },
  ...more,
});

/** A roll of another die than the d20. */
const die = (face: number, sides: number): number => (face - 0.5) / sides;
const battle = (s: GameState) => s.phase as BattlePhase;
const withEffects = (s: GameState, effects: Partial<BattlePhase["effects"]>): GameState => ({ ...s, phase: { ...battle(s), effects: { ...battle(s).effects, ...effects } } });
const on = (s: GameState) => battle(s).effects;
const hps = (s: GameState) => battle(s).enemies.map((e) => e.hp);

function facing(count = 1, foe: Partial<Enemy> = {}, hero: Partial<Character> = {}): GameState {
  const base = heroOf("mage", 1);
  const c = { ...base, inventory: [], mp: 20, hp: 30, ...hero, stats: { ...base.stats, hitDie: 100, mainStat: "int", stats: { str: 10, dex: 14, con: 10, int: 16, wis: 12, cha: 18 } } };
  const s = inBattle(Array.from({ length: count }, () => "ogre" as const), c);
  const enemies = battle(s).enemies.map((e) => ({ ...e, hp: 40, maxHp: 40, ac: 12, attack: { bonus: -30, damage: flat(1), count: 1 }, ...foe }));
  return { ...s, phase: { ...battle(s), enemies } };
}

const cast = (id: string, target?: AimTarget | number[]) => ({ type: "cast", spell: id, target }) as const;
const use = (id: string, target?: AimTarget) => ({ type: "skill", skill: id, target }) as const;
const END = { type: "endTurn" } as const;

describe("a spell whose effects are for different targets", () => {
  const spark = spell("spark", [{ do: "heal", to: "ally", dice: flat(4), stat: "main" }, { do: "damage", to: "enemy", dice: flat(5), stat: "main", save: "con" }], { cost: 2 });
  const engine = createEngine(game([], [spark]));
  const hurt = facing(2, {}, { hp: 10 });

  it("does only what is for the one it is cast on, with the main stat of the class", () => {
    const own = engine.step(hurt, cast("spark", "hero"), seq());
    expect([own.state.character!.hp, own.state.character!.mp, ...hps(own.state)]).toEqual([17, 18, 40, 40]);
    const other = engine.step(hurt, cast("spark", 1), seq(d(2)));
    expect([other.state.character!.hp, ...hps(other.state)]).toEqual([10, 40, 32]);
  });

  it("goes for an enemy when nobody is named, and says who can be picked", () => {
    expect(hps(engine.step(hurt, cast("spark"), seq(d(2))).state)).toEqual([32, 40]);
    expect(engine.spellAims("spark")).toEqual({ ally: true, enemy: true });
  });
});

describe("running away", () => {
  const whispers = spell("whispers", [{ do: "damage", dice: flat(6), save: "wis" }, { do: "runAway", when: "hit" }]);
  const fright = skill("fright", [{ do: "runAway", to: "enemies", save: ["str", "dex"], dcStat: "wis" }]);
  const shot = spell("shot", [{ do: "damage", dice: flat(2), hits: 2 }, { do: "runAway", when: "hit" }]);
  const conditions = { ...TERMINAL_VOID.conditions, held: { id: "held", cantFlee: true } } as GameData["conditions"];
  const engine = createEngine(game([fright], [whispers, shot], { conditions }));
  const sword = { id: "sword", type: "weapon", damage: flat(3) } as unknown as Character["weapon"];
  // An action more, so that their turn goes on.
  const armed = (count = 1, foe: Partial<Enemy> = {}): GameState => {
    const s = facing(count, foe, { weapon: sword });
    return { ...s, phase: { ...battle(s), budget: { ...battle(s).budget, actions: 2 } } };
  };

  it("an enemy that fails the save of the damage runs, and the hero strikes at it with their reaction", () => {
    const r = engine.step(armed(), cast("whispers", 0), seq(d(2), d(15)));
    expect(keysOf(r)).toEqual(["battle.spell.cast", "battle.spell.burst", "battle.runAway", "battle.runAway.strike", "battle.hit"]);
    expect(hps(r.state)[0]).toBeLessThanOrEqual(31);
    expect(battle(r.state)).toMatchObject({ budget: { reaction: false }, effects: { ran: [0] } });
  });

  it("one that saves stays", () => {
    const r = engine.step(armed(), cast("whispers", 0), seq(d(20)));
    expect(keysOf(r)).toEqual(["battle.spell.cast", "battle.spell.half"]);
    expect(battle(r.state).budget.reaction).toBe(true);
  });

  it.each([
    ["the reaction is spent", (s: GameState): GameState => ({ ...s, phase: { ...battle(s), budget: { ...battle(s).budget, reaction: false } } })],
    ["the reactions are off", (s: GameState) => withEffects(s, { reactions: false })],
    ["the weapon is a ranged one", (s: GameState): GameState => ({ ...s, character: { ...s.character!, weapon: { ...sword, ranged: true } } })],
  ])("it runs, and nobody strikes at it, when %s", (_, change) => {
    const r = engine.step(change(armed()), cast("whispers", 0), seq(d(2)));
    expect(keysOf(r)).toEqual(["battle.spell.cast", "battle.spell.burst", "battle.runAway"]);
    expect(hps(r.state)).toEqual([34]);
  });

  it("one that can't move stays", () => {
    const r = engine.step(withEffects(armed(), { conditions: { 0: ["held"] } }), cast("whispers", 0), seq(d(2)));
    expect(keysOf(r)).toEqual(["battle.spell.cast", "battle.spell.burst"]);
  });

  it("runs once until its next turn, however many hits land", () => {
    const r = engine.step(armed(), cast("shot", 0), seq(d(2)));
    expect(keysOf(r).filter((key) => key === "battle.runAway")).toHaveLength(1);
    expect(battle(engine.step(r.state, END, seq(d(2))).state).effects.ran).toEqual([]);
  });

  it("without damage, each enemy saves with its best one, and the hero strikes only at the first that runs", () => {
    const r = engine.step(armed(3), use("fright"), seq(d(20), d(1), d(2), d(1)));
    expect(keysOf(r)).toEqual(["battle.runAway.saved", "battle.runAway", "battle.runAway.strike", "battle.miss", "battle.runAway"]);
    expect(battle(r.state).effects.ran).toEqual([1, 2]);
    const still = engine.step(withEffects(armed(), { conditions: { 0: ["held"] } }), use("fright"), seq());
    expect(keysOf(still)).toEqual(["error.cantRun"]);
  });

  it("a hero runs from an enemy that casts it: it takes their reaction, and the enemy strikes", () => {
    const foe = { spells: ["whispers"], attack: { bonus: 30, damage: flat(5), count: 1 } };
    const r = engine.step(armed(1, foe), END, seq(d(2), d(10)));
    expect(keysOf(r)).toEqual(["battle.spell.cast", "battle.spell.burst", "battle.runAway", "battle.runAway.strike", "battle.hit", "battle.turn"]);
    expect(r.state.character!.hp).toBe(19);
    const spent = armed(1, foe);
    const stays = engine.step({ ...spent, phase: { ...battle(spent), budget: { ...battle(spent).budget, reaction: false } } }, END, seq(d(2), d(10)));
    expect(keysOf(stays)).toEqual(["battle.spell.cast", "battle.spell.burst", "battle.turn"]);
  });
});

describe("a condition that becomes another", () => {
  const nap = spell("nap", [{ do: "condition", to: "enemies", condition: "drowsy", becomes: "asleep", save: "wis" }], { concentration: true });
  const blow = spell("blow", [{ do: "damage", dice: flat(1) }]);
  const venom = spell("venom", [{ do: "damage", dice: flat(1), save: "con" }, { do: "condition", when: "hit", condition: "drowsy", becomes: "held", save: "wis" }]);
  const conditions = { ...TERMINAL_VOID.conditions, drowsy: { id: "drowsy", skipsTurn: true, ends: ["save"] }, held: { id: "held", ends: ["save"] }, asleep: { id: "asleep", skipsTurn: true, ends: ["damage", "save", { turns: 3 }] } } as GameData["conditions"];
  const engine = createEngine(game([], [nap, blow, venom], { conditions }));
  const drowsy = (s = facing(1)): GameState => engine.step(s, cast("nap"), seq(d(2), d(1))).state;
  const lulled = withEffects(facing(), { conditions: { 0: ["drowsy"] }, enemySaves: { 0: { drowsy: { save: "wis", dc: 13, turns: 0, becomes: "asleep", spell: "nap" } } }, concentration: "nap" });

  it("one that fails its save again has the other one, and loses that turn", () => {
    const r = engine.step(lulled, END, seq(d(2)));
    expect(keysOf(r)).toEqual(["battle.condition.gain", "battle.turn"]);
    expect(r.messages[0]).toMatchObject({ params: { condition: "asleep", roll: 2, dc: 13 } });
    expect(on(r.state).conditions[0]).toEqual(["asleep"]);
  });

  it("then it has no more saves: it lasts its turns, or until the spell ends", () => {
    let s = engine.step(lulled, END, seq(d(2))).state;
    expect(on(s).enemySaves[0]).toEqual({ asleep: { turns: 0, spell: "nap" } });
    for (const turns of [1, 2]) {
      const r = engine.step(s, END, seq(d(20)));
      expect(keysOf(r)).toEqual(["battle.turn"]);
      s = r.state;
      expect(on(s).enemySaves[0]).toMatchObject({ asleep: { turns } });
    }
    expect(keysOf(engine.step(s, END, seq(d(20))))).toEqual(["battle.condition.end", "battle.turn"]);
  });

  it("one that makes the second save is free, though that turn is lost", () => {
    const r = engine.step(lulled, END, seq(d(19)));
    expect(keysOf(r)).toEqual(["battle.condition.end", "battle.turn"]);
    expect(on(r.state).conditions[0]).toEqual([]);
  });

  it("the spell leaves the first one, with what it becomes", () => {
    const s = facing(1);
    const more = { ...s, phase: { ...battle(s), budget: { ...battle(s).budget, actions: 2 } } };
    const r = engine.step(more, cast("nap"), seq(d(2)));
    expect(on(r.state).conditions[0]).toEqual(["drowsy"]);
    expect(on(r.state).enemySaves[0]).toMatchObject({ drowsy: { save: "wis", becomes: "asleep", spell: "nap", turns: 0 } });
    // With no action left, the enemy's turn comes at once.
    expect(on(drowsy()).conditions[0]).toEqual(["asleep"]);
  });

  it("being hurt ends the first one if it ends the second", () => {
    expect(keysOf(engine.step(lulled, cast("blow", 0), seq()))).toContain("battle.condition.end");
    const poisoned = withEffects(facing(), { conditions: { 0: ["drowsy"] }, enemySaves: { 0: { drowsy: { save: "wis", dc: 13, turns: 0, becomes: "held" } } } });
    const r = engine.step(poisoned, cast("blow", 0), seq(d(2)));
    expect(keysOf(r)).not.toContain("battle.condition.end");
    expect(on(r.state).conditions[0]).toEqual(["held"]);
  });

  it("one that never gets the second gets none, and one that has either gets no more", () => {
    expect(keysOf(engine.step(facing(1, { sleepless: true }), cast("nap"), seq()))).toEqual(["error.conditionImmune"]);
    expect(keysOf(engine.step(withEffects(facing(), { conditions: { 0: ["asleep"] } }), cast("nap"), seq()))).toEqual(["error.alreadyHas"]);
  });

  it("goes with the damage that lands, too", () => {
    const r = engine.step(facing(), cast("venom", 0), seq(d(2), d(2), d(2)));
    expect(keysOf(r)).toEqual(["battle.spell.cast", "battle.spell.burst", "battle.spell.condition", "battle.condition.gain", "battle.turn"]);
    expect(on(r.state).conditions[0]).toEqual(["held"]);
  });

  it("a hero under it loses the turn, and saves too", () => {
    const foe = { spells: ["nap"], spellDc: 15, attack: { bonus: -30, damage: flat(1), count: 1 } };
    // It fails both, and a hit wakes them.
    const r = engine.step(facing(1, foe), END, seq(d(1), d(1), d(20)));
    expect(keysOf(r).slice(0, 3)).toEqual(["battle.spell.condition", "battle.condition.gain", "battle.crit"]);
    expect(on(r.state).heroConditions).not.toContain("drowsy");
  });
});

describe("a shield against spells", () => {
  const ward = spell("ward", [{ do: "armor", when: "hurt", ac: 5, stops: ["darts", "doom"] }], { cost: 2, reaction: true });
  const darts = spell("darts", [{ do: "damage", dice: flat(2), hits: 3 }], { classes: undefined });
  const ray = spell("ray", [{ do: "damage", dice: flat(4), roll: "attack", hits: 2 }], { classes: undefined });
  const doom = spell("doom", [{ do: "damage", to: "all", dice: flat(3), save: "con" }, { do: "condition", to: "all", condition: "blessed" }], { classes: undefined });
  const engine = createEngine(game([], [ward, darts, ray, doom]));
  // The ogres' spells hit with +6 against the hero's AC of 12.
  const caster = (id: string, count = 1, hero: Partial<Character> = {}) => facing(count, { spells: [id], attack: { bonus: 6, damage: flat(1), count: 1 } }, hero);
  const said = (s: GameState, ...rolls: number[]) => {
    const r = engine.step(s, END, seq(...rolls));
    return { keys: keysOf(r).filter((key) => key !== "battle.turn"), hp: r.state.character!.hp, mp: r.state.character!.mp, state: r.state, messages: r.messages };
  };
  const ac = engine.armorClass(facing().character!);

  it("turns the hit of a spell into a miss, and stays up for its next rolls", () => {
    const r = said(caster("ray"), d(ac - 6), d(ac - 2));
    expect(r.keys).toEqual(["battle.spell.shield", "battle.spell.miss", "battle.spell.miss"]);
    expect(r.messages[1]).toMatchObject({ params: { ac: ac + 5 } });
    expect([r.hp, r.mp]).toEqual([30, 18]);
  });

  it("isn't raised when the spell would hit anyway, or is a critical hit", () => {
    expect(said(caster("ray"), d(ac - 1), d(2))).toMatchObject({ keys: ["battle.spell.strike", "battle.spell.miss"], mp: 20 });
    expect(said(caster("ray"), d(20), d(2)).keys[0]).toBe("battle.spell.strike");
  });

  it("stops the spells it names, which never miss, and nobody casts them again while it is up", () => {
    const r = said(caster("darts", 2), d(2));
    // The second ogre attacks instead.
    expect(r.keys).toEqual(["battle.spell.shield", "battle.spell.stopped", "battle.miss"]);
    expect(r.messages[1]).toMatchObject({ params: { spell: { id: "darts" }, shield: { id: "ward" } } });
    expect([r.hp, r.mp]).toEqual([30, 18]);
    expect(battle(r.state).effects).toMatchObject({ shield: 0, shieldSpell: null });
  });

  it("lets them through without MP, or with the reactions off", () => {
    expect(said(caster("darts", 1, { mp: 1 })).hp).toBe(24);
    const s = caster("darts");
    expect(said({ ...s, phase: { ...battle(s), effects: { ...battle(s).effects, reactions: false } } }).hp).toBe(24);
  });

  it("stops one for everyone only for the hero", () => {
    const r = said(caster("doom", 2), ...Array.from({ length: 6 }, () => d(2)));
    expect(r.hp).toBe(30);
    expect(battle(r.state).effects.heroConditions).toEqual([]);
    expect(hps(r.state).every((hp) => hp < 40)).toBe(true);
    expect(r.keys.filter((key) => key === "battle.spell.stopped")).toHaveLength(1);
  });
});

describe("damage", () => {
  const ray = { do: "damage", dice: dice(1, 6), roll: "attack", damageType: "fire" } as const;

  it("a skill can roll to attack, several times, each at its AC", () => {
    const engine = createEngine(game([skill("volley", [{ ...ray, hits: 2 }])]));
    // 15 hits for 4; 2 misses.
    const r = engine.step(facing(), use("volley", 0), seq(d(15), die(4, 6), d(2)));
    expect(keysOf(r).slice(0, 2)).toEqual(["battle.spell.strike", "battle.spell.miss"]);
    expect(r.messages[0]).toMatchObject({ params: { spell: { ref: "skill", id: "volley" } } });
    expect(hps(r.state)).toEqual([36]);
  });

  it("without a roll or a save it always lands", () => {
    const engine = createEngine(game([skill("pinch", [{ do: "damage", dice: flat(3) }])]));
    expect(hps(engine.step(facing(), use("pinch", 0), seq()).state)).toEqual([37]);
  });

  it("on several enemies it is rolled once, and each one saves", () => {
    const engine = createEngine(game([skill("roar", [{ do: "damage", to: "enemies", dice: dice(1, 10), save: "con", dcStat: "wis" }])]));
    const r = engine.step(facing(2), use("roar"), seq(die(8, 10), d(20), d(2)));
    expect(keysOf(r).slice(0, 3)).toEqual(["battle.skill.harm", "battle.spell.half", "battle.spell.burst"]);
    expect(hps(r.state)).toEqual([36, 32]);
  });

  it("when an enemy's turn ends, while the hero keeps the spell up", () => {
    const aura = spell("aura", [{ do: "damage", to: "enemies", when: "turnEnd", dice: flat(6) }, { do: "condition", to: "self", condition: "blessed" }], { concentration: true });
    const engine = createEngine(game([], [aura]));
    // With nothing left to do, the turn passes to the ogre.
    const r = engine.step(facing(), cast("aura"), seq(d(5)));
    expect(keysOf(r)).toContain("battle.spell.lingers");
    expect(hps(r.state)).toEqual([34]);
  });
});

describe("what happens on a hit", () => {
  const bolt = { do: "damage", dice: flat(10), roll: "attack" } as const;

  it("a condition, only if it lands and the enemy doesn't save", () => {
    const engine = createEngine(game([skill("sting", [bolt, { do: "condition", when: "hit", condition: "prone", save: "con", dcStat: "wis" }])]));
    const down = (...rolls: number[]) => battle(engine.step(facing(), use("sting", 0), seq(...rolls)).state).effects.conditions[0] ?? [];
    expect(down(d(15), d(2))).toEqual(["prone"]);
    expect(down(d(15), d(20))).toEqual([]);
    expect(down(d(2))).toEqual([]);
  });

  it("the hero gets back a share of the damage, never more than the enemy had", () => {
    const engine = createEngine(game([skill("bite", [bolt, { do: "heal", when: "hit", share: 0.5 }])]));
    const after = (foe: Partial<Enemy>) => engine.step(facing(2, foe, { hp: 10 }), use("bite", 0), seq(d(15))).messages;
    expect(after({})).toContainEqual(expect.objectContaining({ key: "battle.spell.drain", params: { hero: "Ada", hp: 5 } }));
    expect(after({ hp: 4 })).toContainEqual(expect.objectContaining({ key: "battle.spell.drain", params: { hero: "Ada", hp: 2 } }));
  });
});

describe("a condition the hero keeps up with a spell", () => {
  const bless = spell("bless", [{ do: "condition", to: "self", condition: "blessed" }], { concentration: true });
  const other = spell("other", [{ do: "condition", condition: "asleep", save: "wis" }], { concentration: true });
  const engine = createEngine(game([], [bless, other]));

  it("ends when they start another one", () => {
    const up = engine.step(facing(), cast("bless"), seq()).state;
    expect(battle(up).effects.heroConditions).toEqual(["blessed"]);
    const next = engine.step({ ...up, phase: { ...battle(up), budget: { ...battle(up).budget, actions: 1 } } }, cast("other", 0), seq(d(1))).state;
    expect(battle(next).effects).toMatchObject({ heroConditions: [], conditions: { 0: ["asleep"] }, concentration: "other" });
  });

  it("a condition everyone has already is refused before paying", () => {
    const s = facing();
    const asleep: GameState = { ...s, phase: { ...battle(s), effects: { ...battle(s).effects, conditions: { 0: ["asleep"] } } } };
    const r = engine.step(asleep, cast("other", 0), seq());
    expect(r.state.character?.mp).toBe(20);
    expect(hps(r.state)).toEqual([40]);
    expect(keysOf(r)[0]).toMatch(/^error\./);
  });
});

const passive = (effect: Effect) => skill("trait", [effect], { cost: "passive" });
/** Half of the hits of these types of damage. */
const dodging = (types: string[]) => createEngine(game([skill("dodge", [{ do: "lessDamage", takes: 0.5, types }], { cost: "reaction" })]));
/** What a hit of 10 takes from the hero who dodges those types. */
const lost = (types: string[]) => 30 - (dodging(types).step(facing(1, { attack: { bonus: 5, damage: flat(10), damageType: "physical", count: 1 } }), END, seq(d(15))).state.character?.hp ?? 0);

describe("the same effect at another moment, or with other fields", () => {
  const ATTACK = { type: "attack", target: 0 } as const;

  it("HP back can be temporary when it is used, at full HP too", () => {
    const own = createEngine(game([skill("vigor", [{ do: "heal", dice: flat(5), temporary: true }], { cost: "bonus" })]));
    const full = facing();
    const r = own.step({ ...full, character: { ...full.character!, hp: own.maxHp(full.character!.stats, 1) } }, use("vigor"), seq());
    expect(battle(r.state).effects.tempHp).toBe(5);
  });

  it("a mark of a skill has damage of its own, until the enemy falls", () => {
    const own = createEngine(game([skill("mark", [{ do: "mark", dice: flat(3) }], { cost: "bonus" })]));
    const marked = own.step(facing(2), use("mark", 0), seq()).state;
    const [weapon, extra] = [own.step(facing(2), ATTACK, seq(d(15), 0)), own.step(marked, ATTACK, seq(d(15), 0))];
    expect((hps(weapon.state)[0] ?? 0) - (hps(extra.state)[0] ?? 0)).toBe(3);
    expect(keysOf(extra)).toContain("battle.skill.extra");
  });

  it("damage on every hit needs no condition, and may be only a stat", () => {
    const own = createEngine(game([passive({ do: "damage", when: "hit", stat: "cha" })]));
    const plain = createEngine(game([]));
    expect((hps(plain.step(facing(), ATTACK, seq(d(15), 0)).state)[0] ?? 0) - (hps(own.step(facing(), ATTACK, seq(d(15), 0)).state)[0] ?? 0)).toBe(4);
  });

  it("more armor goes on top of any", () => {
    const c = facing().character!;
    const armorWith = (...effects: Effect[]) => createEngine(game(effects.map((effect, i) => ({ ...passive(effect), id: `trait${i}` })))).armorClass(c);
    expect([armorWith({ do: "armor", ac: 1 }) - armorWith(), armorWith({ do: "armor", base: 20 }, { do: "armor", ac: 1 })]).toEqual([1, 21]);
  });

  it("a share of the hit can be only for some types of damage", () => {
    expect([lost(["physical"]), lost(["fire"])]).toEqual([5, 10]);
  });
});

describe("an effect for everyone", () => {
  const blast = spell("blast", [{ do: "damage", to: "all", dice: flat(12), damageType: "fire", save: "con" }], { cost: 2 });
  const everyone = createEngine(game([], [blast]));

  it("reaches every enemy and the hero, each with a save, and asks for no target", () => {
    expect(everyone.spellAims("blast")).toEqual({ ally: false, enemy: false });
    // The first ogre saves, the second one and the hero don't.
    const r = everyone.step(facing(2), cast("blast"), seq(d(20), d(2), d(2)));
    expect(keysOf(r).slice(0, 4)).toEqual(["battle.spell.cast", "battle.spell.half", "battle.spell.burst", "battle.spell.burst"]);
    expect(hps(r.state)).toEqual([34, 28]);
    expect(r.messages[3]).toMatchObject({ tone: "bad", params: { damage: 12 } });
  });

  it("without a save it lands on everyone, and what comes on a hit too, but nobody lives off their own damage", () => {
    const quake = spell("quake", [{ do: "damage", to: "all", dice: flat(6) }, { do: "heal", when: "hit", share: 0.5 }, { do: "condition", when: "hit", condition: "blessed" }]);
    const { state } = createEngine(game([], [quake])).step(facing(1, {}, { hp: 20 }), cast("quake"), seq());
    // 3 back from the ogre.
    expect([...hps(state), state.character!.hp]).toEqual([34, 17]);
    expect(battle(state).effects).toMatchObject({ heroConditions: ["blessed"], conditions: { 0: ["blessed"] } });
  });

  it("a condition: whoever fails the save", () => {
    const gas = spell("gas", [{ do: "condition", to: "all", condition: "blessed", save: "con" }]);
    const { state } = createEngine(game([], [gas])).step(facing(2), cast("gas"), seq(d(2), d(20), d(2), d(2)));
    expect(battle(state).effects).toMatchObject({ heroConditions: ["blessed"], conditions: { 0: ["blessed"] } });
  });

  it("may make the hero lose the spell they keep up", () => {
    const ward = spell("ward", [{ do: "condition", to: "self", condition: "blessed" }], { concentration: true });
    const engine = createEngine(game([], [ward, { ...blast, bonusAction: true }]));
    const kept = engine.step(facing(), cast("ward"), seq()).state;
    expect(battle(kept).effects.concentration).toBe("ward");
    const r = engine.step(kept, cast("blast"), seq(d(20), d(2), d(2)));
    expect(keysOf(r)).toContain("battle.concentration.end");
  });

  it("the hero falls when everyone does", () => {
    const r = everyone.step(facing(2, { hp: 1, xpReward: 0 }, { hp: 1, gold: 100 }), cast("blast"), seq(d(2), d(2), d(2)));
    expect(keysOf(r)).toContain("battle.defeat.group");
    expect(r.state.phase.kind).toBe("explore");
    expect(r.state.character!.hp).toBeGreaterThan(0);
  });

  it("an enemy's reaches the hero, the other enemies and itself", () => {
    const burst = skill("burst", [{ do: "damage", to: "all", dice: flat(10), save: "dex", dcStat: "con" }], { classes: {}, uses: 1 });
    const { state } = createEngine(game([burst])).step(facing(2, { skills: ["burst"], stats: { con: 10, dex: 10 } }), END, seq(d(2)));
    // Both use it, and everyone fails every save.
    expect([...hps(state), state.character!.hp]).toEqual([20, 20, 10]);
  });
});

describe("an enemy", () => {
  it("uses the same effects on the hero, from a skill or a spell", () => {
    const effects: Effect[] = [{ do: "damage", dice: flat(6), roll: "attack" }, { do: "heal", when: "hit", share: 0.5 }, { do: "condition", when: "hit", condition: "prone" }];
    const engine = createEngine(game([skill("claw", effects)], [spell("curse", effects)]));
    for (const foe of [{ skills: ["claw"] }, { spells: ["curse"], mp: 5 }]) {
      const s = facing(1, { ...foe, hp: 20, attack: { bonus: 5, damage: flat(1), count: 1 } });
      const r = engine.step(s, END, seq(d(15), d(5), d(5)));
      expect([r.state.character!.hp, hps(r.state)[0]], JSON.stringify(foe)).toEqual([24, 23]);
      expect(keysOf(r)).toEqual(expect.arrayContaining(["battle.spell.strike", "battle.spell.drain", "battle.condition.start"]));
    }
  });
});
