import { describe, expect, it } from "vitest";
import { dice } from "../dice";
import { createEngine } from "../engine";
import type { GameData } from "../game-data";
import { d, heroOf, inBattle, keysOf, never, seq, TERMINAL_VOID } from "../test/helpers";
import type { BattlePhase, Character, GameState, Spell } from "../types";
import { FULL_BUDGET, NO_EFFECTS } from "./constants";

/** Terminal Void with a cleric's spells for its mage, and nothing else of the mage's. */
const heals = (id: string, more: Partial<Spell> = {}): Spell => ({ id, classes: { mage: 1 }, cost: 2, effects: [{ do: "heal", to: "ally", dice: dice(2, 4, 3) }], ...more });
const SPELLS: Record<string, Spell> = {
  cure: heals("cure"),
  word: heals("word", { bonusAction: true }),
  spark: { id: "spark", classes: { mage: 1 }, cost: 0, effects: [{ do: "damage", dice: dice(1, 8), roll: "attack" }] },
};
const gameWith = (spells: Record<string, Spell>, more: Partial<GameData> = {}): GameData => ({ ...TERMINAL_VOID, spells, skills: {}, ...more });
const { step, spellDice } = createEngine(gameWith(SPELLS));

const battle = (s: GameState) => s.phase as BattlePhase;
const cast = (spell: string) => ({ type: "cast", spell }) as const;
const hurt = (over: Partial<Character> = {}, phase: Partial<BattlePhase> = {}) => inBattle("ogre", { ...heroOf("mage", 5), hp: 5, mp: 6, inventory: [], ...over }, phase);
/** Both d4 show a 2: with the +3, 7 HP. */
const TWOS = [0.3, 0.3];

describe("spells that heal", () => {
  it("give HP back for MP and the action, with their roll", () => {
    const r = step(hurt(), cast("cure"), seq(...TWOS));
    expect(r.messages[0]).toMatchObject({ key: "battle.spell.heal", tone: "good", params: { hero: "Ada", spell: { ref: "spell", id: "cure" }, hp: 7, dice: "2d4+3", diceRoll: 7 } });
    expect(r.state.character).toMatchObject({ hp: 12, mp: 4 });
    expect(battle(r.state).budget).toEqual({ ...FULL_BUDGET, actions: 0, costly: "cast" });
    expect(spellDice(heroOf("mage", 5), "cure")).toEqual(dice(2, 4, 3));
  });

  it("stop at the most HP, and are refused with all of it", () => {
    const { hp } = heroOf("mage", 5);
    const r = step(hurt({ hp: hp - 1 }), cast("cure"), seq(...TWOS));
    expect(r.messages[0]).toMatchObject({ params: { hp: 1 } });
    const full = hurt({ hp });
    expect(step(full, cast("cure"), never)).toMatchObject({ state: full, messages: [{ key: "inventory.hpFull" }] });
  });

  it("work for one who can't attack: they are no attack", () => {
    const charmed = { ...TERMINAL_VOID.conditions, charmed: { id: "charmed", cantAttack: true } };
    const engine = createEngine(gameWith(SPELLS, { conditions: charmed }));
    const s = hurt({}, { effects: { ...NO_EFFECTS, heroConditions: ["charmed"] } });
    expect(keysOf(engine.step(s, cast("spark"), never))).toEqual(["error.cantAttack"]);
    expect(keysOf(engine.step(s, cast("cure"), seq(...TWOS)))[0]).toBe("battle.spell.heal");
  });
});

describe("spells of the bonus action", () => {
  it("leave the action, and can't be cast twice", () => {
    const r = step(hurt(), cast("word"), seq(...TWOS));
    expect(battle(r.state).budget).toEqual({ ...FULL_BUDGET, bonus: false, costly: "cast" });
    expect(keysOf(step(r.state, cast("word"), never))).toEqual(["error.noBonus"]);
    expect(keysOf(step(r.state, cast("cure"), seq(...TWOS)))[0]).toBe("battle.spell.heal");
  });

  it("the turn waits for one that can still be cast, and passes when none can", () => {
    // The spark misses; the ogre would answer if the turn passed.
    const waits = step(hurt(), cast("spark"), seq(d(1)));
    expect(keysOf(waits)).toEqual(["battle.spell.miss"]);
    expect(battle(waits.state).budget).toMatchObject({ actions: 0, bonus: true });
    const noMp = step(hurt({ mp: 1 }), cast("spark"), seq(d(1), d(1)));
    expect(keysOf(noMp)).toEqual(["battle.spell.miss", "battle.miss", "battle.turn"]);
  });
});
