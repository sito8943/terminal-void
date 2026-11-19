import { describe, expect, it } from "vitest";
import { step } from "../step";
import { never, withHero } from "../test/helpers";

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
