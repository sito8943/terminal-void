import { describe, expect, it } from "vitest";
import { step } from "../step";
import { createWeapon } from "../character";
import { inBattle, never, withHero } from "../test/helpers";

describe("inventory", () => {
  it("uses a potion when hurt", () => {
    const { state, messages } = step(withHero({ hp: 70 }), { type: "useItem", index: 0 }, never);
    expect(state.character?.hp).toBe(80);
    expect(state.character?.inventory).toHaveLength(1);
    expect(messages[0]).toMatchObject({ key: "inventory.used", params: { item: { ref: "item", id: "potion" }, hp: 10 } });
  });

  it("does not waste a potion at full HP", () => {
    const s0 = withHero();
    expect(step(s0, { type: "useItem", index: 0 }, never).state).toBe(s0);
  });
});

describe("equipping", () => {
  const spareWeapons = [createWeapon("sword"), createWeapon("axe")];

  it("swaps with the one in hand, also in camp", () => {
    for (const phase of [{ kind: "explore" }, { kind: "camp", turns: 0 }] as const) {
      const { state, messages } = step({ ...withHero({ spareWeapons }), phase }, { type: "equip", id: "sword" }, never);
      expect(state.character?.weapon.id).toBe("sword");
      expect(state.character?.spareWeapons.map((w) => w.id)).toEqual(["axe", "bow"]);
      expect(messages[0]).toMatchObject({ key: "inventory.equipped", params: { weapon: { id: "sword" }, old: { id: "bow" } } });
    }
  });

  it("not in battle, and only weapons in the bag", () => {
    const fighting = inBattle("slime", { spareWeapons });
    expect(step(fighting, { type: "equip", id: "sword" }, never)).toMatchObject({ state: fighting, messages: [{ key: "error.inBattle" }] });
    const s0 = withHero({ spareWeapons });
    for (const id of ["bow", "war_hammer"]) expect(step(s0, { type: "equip", id }, never)).toMatchObject({ state: s0, messages: [{ key: "error.noSuchWeapon" }] });
  });
});
