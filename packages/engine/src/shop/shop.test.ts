import { describe, expect, it } from "vitest";
import { shopOffers } from ".";
import { createCharacter } from "../character";
import { step } from "../step";
import { never, withHero } from "../test/helpers";
import type { Character } from "../types";

describe("shop", () => {
  it("only offers weapons better than the equipped one", () => {
    const names = (c: Character) => shopOffers(c).map((o) => o.name);
    expect(names(createCharacter("Sito", "hunter"))).toEqual(["Potion", "Sword", "Axe", "War Hammer"]);
    expect(names(createCharacter("Sito", "warrior"))).toEqual(["Potion", "Axe", "War Hammer"]);
  });

  it("buying a weapon pays and equips it", () => {
    const { state } = step(withHero({ gold: 100 }), { type: "buy", kind: "weapon", key: "axe" }, never);
    expect(state.character?.gold).toBe(20);
    expect(state.character?.weapon).toEqual({ name: "Axe", damage: 7 });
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
    expect(r.messages[0]?.text).toBe("Not enough gold. You need 15 gold.");
  });

  it("refuses weapons that are not an upgrade", () => {
    const s0 = withHero({ gold: 999, weapon: { name: "Axe", damage: 7 } });
    expect(step(s0, { type: "buy", kind: "weapon", key: "sword" }, never).state).toBe(s0);
  });
});
