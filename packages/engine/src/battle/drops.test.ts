import { describe, expect, it } from "vitest";
import { createEngine } from "../engine";
import { d, heroOf, inBattle, keysOf, seq, TERMINAL_VOID } from "../test/helpers";
import type { BattlePhase, Character, Drop, Weapon } from "../types";

/** Terminal Void with a goblin that leaves these. */
const withDrops = (drops: readonly Drop[], over: Partial<typeof TERMINAL_VOID> = {}) =>
  createEngine({ ...TERMINAL_VOID, ...over, enemies: { ...TERMINAL_VOID.enemies, goblin: { ...TERMINAL_VOID.enemies.goblin!, drops } } });

/** Beats it with one blow. After the attack's two rolls (d20 and nothing: the weapon is flat), `rolls` are for the drops. */
function beat(engine: ReturnType<typeof withDrops>, hero: Character, ...rolls: number[]) {
  const state = inBattle("goblin", hero);
  const phase = state.phase as BattlePhase;
  return engine.step({ ...state, phase: { ...phase, enemies: [{ ...engine.createEnemy("goblin"), hp: 1 }] } }, { type: "attack" }, seq(d(15), ...rolls));
}

describe("drops", () => {
  const warrior = heroOf("warrior", 3, { inventory: [] });

  it("each one has its own chance", () => {
    const engine = withDrops([{ item: "potion", chance: 0.25 }, { item: "axe", chance: 0.5 }]);
    const both = beat(engine, warrior, 0.24, 0.49);
    expect(both.state.character).toMatchObject({ inventory: [{ id: "potion" }], spareWeapons: [{ id: "axe" }] });
    expect(both.messages.filter(({ key }) => key === "battle.drop").map(({ params }) => params)).toEqual([
      { enemy: { ref: "enemy", id: "goblin" }, item: { ref: "item", id: "potion" } },
      { enemy: { ref: "enemy", id: "goblin" }, item: { ref: "item", id: "axe" } },
    ]);
    const second = beat(engine, warrior, 0.25, 0.49);
    expect(second.state.character).toMatchObject({ inventory: [], spareWeapons: [{ id: "axe" }] });
    expect(keysOf(beat(engine, warrior, 0.25, 0.5))).not.toContain("battle.drop");
  });

  it("a weapon of another class, or one the hero has, never drops and takes no roll", () => {
    const engine = withDrops([{ item: "bow", chance: 0.5 }, { item: "sword", chance: 0.5 }, { item: "potion", chance: 0.5 }]);
    const { character } = beat(engine, { ...warrior, spareWeapons: [engine.createWeapon("sword")] }, 0.1, 0.9, 0.9).state;
    expect(character?.spareWeapons.map(({ id }) => id)).toEqual(["sword"]);
    expect(character?.inventory).toHaveLength(1);
  });

  it("a weapon without a class is for everyone", () => {
    const { class: _, ...club } = TERMINAL_VOID.items.axe as Weapon;
    const engine = withDrops([{ item: "club", chance: 1 }], { items: { ...TERMINAL_VOID.items, club: { ...club, id: "club" } } });
    for (const cls of ["mage", "rogue"] as const) expect(beat(engine, heroOf(cls, 3)).state.character?.spareWeapons).toMatchObject([{ id: "club" }]);
  });

  it("a found weapon without a price doesn't stop the shop from offering better ones", () => {
    const items = { ...TERMINAL_VOID.items, rusty_axe: { id: "rusty_axe", type: "weapon", class: "warrior", damage: { count: 1, sides: 4, bonus: 0 } } } as const;
    const engine = withDrops([{ item: "rusty_axe", chance: 1 }], { items });
    const hero = beat(engine, engine.createCharacter("Ada", "warrior")).state.character!;
    expect(engine.shopOffers(hero).map(({ item }) => item.id)).toEqual(["potion", "greater_potion", "holy_water", "axe", "war_hammer"]);
  });
});
