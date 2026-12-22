import { describe, expect, it } from "vitest";
import { shopOffers } from ".";
import { createCharacter } from "../character";
import { step } from "../step";
import { never, withHero } from "../test/helpers";
import type { Character } from "../types";

describe("shop", () => {
  it("only offers pricier weapons than the equipped one, for the hero's class", () => {
    const keys = (c: Character) => shopOffers(c).map((o) => o.key);
    expect(keys(createCharacter("Sito", "hunter"))).toEqual(["potion", "sword", "axe", "war_hammer", "longbow", "crossbow"]);
    expect(keys(createCharacter("Sito", "rogue"))).toEqual(["potion", "sword", "axe", "war_hammer", "twin_daggers", "shadow_blade"]);
    expect(keys(createCharacter("Sito", "warrior"))).toEqual(["potion", "axe", "war_hammer"]);
  });

  it("buying a weapon pays and equips it", () => {
    const { state } = step(withHero({ gold: 100 }), { type: "buy", kind: "weapon", key: "axe" }, never);
    expect(state.character?.gold).toBe(20);
    expect(state.character?.weapon).toEqual({ id: "axe", damage: { count: 1, sides: 10, bonus: 2 } });
  });

  it("buying a potion adds it to the bag", () => {
    const { state } = step(withHero({ gold: 15 }), { type: "buy", kind: "item", key: "potion" }, never);
    expect(state.character?.gold).toBe(0);
    expect(state.character?.inventory).toHaveLength(3);
  });

  it("fails without enough gold", () => {
    const s0 = withHero({ gold: 10 });
    const r = step(s0, { type: "buy", kind: "item", key: "potion" }, never);
    expect(r.state).toBe(s0);
    expect(r.messages[0]).toMatchObject({ key: "error.notEnoughGold", params: { price: 15 } });
  });

  it("refuses weapons of another class", () => {
    const s0 = withHero({ gold: 999 });
    expect(step(s0, { type: "buy", kind: "weapon", key: "shadow_blade" }, never).state).toBe(s0);
  });

  it("refuses weapons that are not an upgrade", () => {
    const s0 = withHero({ gold: 999, weapon: { id: "axe", damage: { count: 1, sides: 10, bonus: 2 } } });
    expect(step(s0, { type: "buy", kind: "weapon", key: "sword" }, never).state).toBe(s0);
  });
});
