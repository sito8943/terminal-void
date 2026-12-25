import { describe, expect, it } from "vitest";
import { createCharacter, createWeapon, never, sellPrice, shopOffers, step, withHero } from "../test/helpers";
import type { Character } from "../types";

const keys = (c: Character) => shopOffers(c).map((o) => o.item.id);

const bag = (gold = 0) => withHero({ gold, spareWeapons: [createWeapon("sword"), createWeapon("axe"), createWeapon("magi_staff")] });

describe("shop", () => {
  it("only offers pricier weapons than the best one owned, for the hero's class", () => {
    expect(keys(createCharacter("Sito", "hunter"))).toEqual(["potion", "greater_potion", "holy_water", "longbow", "crossbow", "dawn_bow"]);
    expect(keys(createCharacter("Sito", "rogue"))).toEqual(["potion", "greater_potion", "holy_water", "twin_daggers", "shadow_blade", "sun_blade"]);
    expect(keys(createCharacter("Sito", "warrior"))).toEqual(["potion", "greater_potion", "holy_water", "axe", "war_hammer", "disruption_mace"]);
    // The best one counts even if it is in the bag.
    expect(keys({ ...createCharacter("Sito", "warrior"), spareWeapons: [createWeapon("axe")] })).toEqual(["potion", "greater_potion", "holy_water", "war_hammer", "disruption_mace"]);
  });

  it("a weapon of another damage type is never worse: holy ones against the undead", () => {
    // The holy sun blade costs more, but the piercing and dark ones stay on offer
    const rogue = { ...createCharacter("Sito", "rogue"), spareWeapons: [createWeapon("sun_blade")] };
    expect(keys(rogue)).toEqual(["potion", "greater_potion", "holy_water", "twin_daggers", "shadow_blade"]);
    const warrior = { ...createCharacter("Sito", "warrior"), spareWeapons: [createWeapon("war_hammer")] };
    expect(keys(warrior)).toEqual(["potion", "greater_potion", "holy_water", "axe", "disruption_mace"]);
  });

  it("buying a weapon pays and puts it in the bag, without equipping it", () => {
    const { state } = step(withHero({ gold: 100 }), { type: "buy", key: "longbow" }, never);
    expect(state.character?.gold).toBe(20);
    expect(state.character?.weapon.id).toBe("bow");
    expect(state.character?.spareWeapons).toEqual([createWeapon("longbow")]);
  });

  it("buying a potion adds it to the bag", () => {
    const { state } = step(withHero({ gold: 15 }), { type: "buy", key: "potion" }, never);
    expect(state.character?.gold).toBe(0);
    expect(state.character?.inventory).toHaveLength(3);
  });

  it("fails without enough gold", () => {
    const s0 = withHero({ gold: 10 });
    const r = step(s0, { type: "buy", key: "potion" }, never);
    expect(r.state).toBe(s0);
    expect(r.messages[0]).toMatchObject({ key: "error.notEnoughGold", params: { price: 15 } });
  });

  it("refuses weapons of another class", () => {
    const s0 = withHero({ gold: 999 });
    for (const key of ["shadow_blade", "sword", "war_hammer"] as const) expect(step(s0, { type: "buy", key }, never).state).toBe(s0);
  });

  it("refuses weapons that are not an upgrade", () => {
    const s0 = withHero({ gold: 999, weapon: createWeapon("crossbow") });
    expect(step(s0, { type: "buy", key: "longbow" }, never).state).toBe(s0);
  });
});

describe("selling weapons", () => {
  it("pays half the price; starter weapons are worth the same as the sword", () => {
    expect((["sword", "axe", "war_hammer", "bow", "dagger", "staff"] as const).map((k) => sellPrice(createWeapon(k)))).toEqual([20, 40, 75, 20, 20, 20]);
    expect(sellPrice(createWeapon("magi_staff"))).toBeNull();
  });

  it("takes it out of the bag", () => {
    const { state, messages } = step(bag(5), { type: "sell", id: "axe" }, never);
    expect(state.character?.gold).toBe(45);
    expect(state.character?.spareWeapons.map((w) => w.id)).toEqual(["sword", "magi_staff"]);
    expect(messages[0]).toMatchObject({ key: "shop.sold", params: { item: { ref: "item", id: "axe" }, price: 40 } });
  });

  it.each([["bow", "error.sellEquipped"], ["war_hammer", "error.noSuchWeapon"], ["magi_staff", "error.notSellable"]])("not %s: %s", (id, key) => {
    const s0 = bag();
    const r = step(s0, { type: "sell", id }, never);
    expect(r.state).toBe(s0);
    expect(r.messages[0]?.key).toBe(key);
  });
});
