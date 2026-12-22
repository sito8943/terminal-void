import { describe, expect, it } from "vitest";
import { createCharacter } from "../character";
import { step } from "../step";
import { d, hits, inBattle, never, seq } from "../test/helpers";
import type { Weapon } from "../types";

const SLIME = { ref: "enemy", id: "slime" };
const ROLL_11 = { roll: 11, fumble: 1, crit: 20 };

describe("battle: strikes", () => {
  it("hero first: hero hits, enemy hits back", () => {
    const { state, messages } = step(inBattle("slime"), { type: "attack" }, hits());
    expect(messages).toEqual([
      {
        key: "battle.hit",
        params: { attacker: "Sito", target: SLIME, damage: 15, ...ROLL_11, dodgeRoll: 1, defense: 1, dodgeTarget: 20, dice: "4", diceRoll: 4 },
        tone: "info",
      },
      {
        key: "battle.hit",
        params: { attacker: SLIME, target: "Sito", damage: 5, ...ROLL_11, dodgeRoll: 1, defense: 1, dodgeTarget: 20, dice: "1", diceRoll: 1 },
        tone: "info",
      },
    ]);
    expect(state.character?.hp).toBe(75);
    expect(state.phase).toMatchObject({ kind: "battle", enemies: [{ hp: 25 }], heroFirst: true });
  });

  it("enemy first: enemy strikes before the hero", () => {
    const { messages } = step(inBattle("slime", {}, false), { type: "attack" }, hits());
    expect(messages.map((m) => m.params)).toMatchObject([{ attacker: SLIME }, { attacker: "Sito" }]);
  });

  it("natural 1 misses", () => {
    // hero rolls 1 (miss, no dodge roll), slime hits normally
    const { state, messages } = step(inBattle("slime"), { type: "attack" }, seq(d(1), d(11), d(1)));
    expect(messages[0]).toMatchObject({ key: "battle.miss", params: { attacker: "Sito", roll: 1 } });
    expect(state.phase).toMatchObject({ enemies: [{ hp: 40 }] });
  });

  it("natural 20 is a critical hit: weapon roll doubled", () => {
    // flat bow 4 → ATK 11 + 4×2
    const { state, messages } = step(inBattle("slime"), { type: "attack" }, seq(d(20), d(11), d(1)));
    expect(messages[0]).toMatchObject({ key: "battle.crit", params: { damage: 19, roll: 20, diceRoll: 8 } });
    expect(state.phase).toMatchObject({ enemies: [{ hp: 21 }] });
  });

  it("weapon dice are rolled on every hit", () => {
    // sword 1d8+1: attack 11, dodge 1, sword die 8 → 9; ATK 11 → 20 damage
    const s0 = inBattle("slime", { weapon: { id: "sword", damage: { count: 1, sides: 8, bonus: 1 } } });
    const { messages } = step(s0, { type: "attack" }, seq(d(11), d(1), 0.99, d(11), d(1)));
    expect(messages[0]).toMatchObject({ key: "battle.hit", params: { damage: 20, dice: "1d8+1", diceRoll: 9 } });
  });

  it("dodge: d20 + DEF reaching the target avoids the hit", () => {
    // slime DEF 1: dodge roll 19 + 1 = 20
    const { state, messages } = step(inBattle("slime"), { type: "attack" }, seq(d(11), d(19), d(11), d(1)));
    expect(messages[0]).toMatchObject({
      key: "battle.dodge",
      params: { attacker: "Sito", target: SLIME, roll: 11, dodgeRoll: 19, defense: 1, dodgeTarget: 20 },
    });
    expect(state.phase).toMatchObject({ enemies: [{ hp: 40 }] });
  });

  it("dodge: one short of the target still gets hit", () => {
    const { messages } = step(inBattle("slime"), { type: "attack" }, seq(d(11), d(18), d(11), d(1)));
    expect(messages[0]?.key).toBe("battle.hit");
  });
});

describe("battle: outcomes", () => {
  it("victory gives XP and gold, records the enemy, no healing", () => {
    let state = inBattle("slime");
    const rng = hits();
    for (let i = 0; i < 3; i++) state = step(state, { type: "attack" }, rng).state;
    const c = state.character!;
    expect(state.phase.kind).toBe("explore");
    expect(c.hp).toBe(70); // two enemy hits, no heal after battle (rest instead)
    expect(c.xp).toBe(21);
    expect(c.gold).toBe(2);
    expect(c.defeatedEnemies).toEqual(["slime"]);
    expect(state.log.at(-1)).toMatchObject({ key: "log.victory", params: { hero: "Sito", enemy: SLIME, xp: 21, gold: 2 } });
  });

  it("enemy first can win before the hero acts", () => {
    const { state, messages } = step(inBattle("orc", { hp: 1 }, false), { type: "attack" }, hits());
    expect(state.phase.kind).toBe("explore");
    expect(state.character?.hp).toBe(80);
    expect(messages.map((m) => m.key)).toEqual(["battle.hit", "battle.defeat.1", "battle.defeat.2"]);
  });

  it("victory can level up", () => {
    let state = inBattle("slime", { xp: 40 });
    const rng = hits();
    let keys: string[] = [];
    for (let i = 0; i < 3; i++) {
      const r = step(state, { type: "attack" }, rng);
      state = r.state;
      keys = r.messages.map((m) => m.key);
    }
    expect(state.character?.level).toBe(2);
    expect(keys).toContain("battle.levelUp");
  });

  it("defeat: full heal, lose half the gold (rounded down), back to explore at the start room", () => {
    const far = { ...inBattle("orc", { hp: 1, gold: 25 }), room: "heap_wastes" as const };
    const { state, messages } = step(far, { type: "attack" }, hits());
    expect(state.phase.kind).toBe("explore");
    expect(state.room).toBe("edge_of_void");
    expect(messages.at(-2)?.params).toEqual({ room: { ref: "room", id: "edge_of_void" } });
    expect(state.character?.hp).toBe(80);
    expect(state.character?.gold).toBe(13);
    expect(messages.slice(-2).map((m) => m.key)).toEqual(["battle.defeat.2", "battle.goldLost"]);
    expect(messages.at(-1)).toMatchObject({ params: { gold: 12, total: 13 } });
    expect(state.log.at(-1)).toMatchObject({ key: "log.defeat", params: { gold: 12 } });
  });

  it("defeat with no gold: no gold message", () => {
    const { state, messages } = step(inBattle("orc", { hp: 1, gold: 1 }), { type: "attack" }, hits());
    expect(state.character?.gold).toBe(1);
    expect(messages.at(-1)?.key).toBe("battle.defeat.2");
  });
});

describe("battle: potion", () => {
  it("heals, is consumed, enemy still attacks", () => {
    const { state } = step(inBattle("slime", { hp: 40 }), { type: "usePotion" }, hits());
    expect(state.character?.hp).toBe(40 + 30 - 5);
    expect(state.character?.inventory).toHaveLength(1);
  });

  it("no potions: no round is played", () => {
    const s0 = inBattle("slime", { inventory: [] });
    const { state, messages } = step(s0, { type: "usePotion" }, never);
    expect(state).toBe(s0);
    expect(messages[0]?.key).toBe("battle.noPotions");
  });
});

describe("battle: flee", () => {
  it("d20 ≥ 11 escapes", () => {
    const { state, messages } = step(inBattle("slime"), { type: "flee" }, seq(d(11)));
    expect(state.phase.kind).toBe("explore");
    expect(messages[0]).toMatchObject({ key: "battle.flee.1", params: { roll: 11 } });
    expect(state.log.at(-1)).toMatchObject({ key: "log.fled" });
  });

  it("d20 ≤ 10 fails and the enemy attacks", () => {
    const { state, messages } = step(inBattle("slime"), { type: "flee" }, seq(d(10), d(11), d(1)));
    expect(state.phase.kind).toBe("battle");
    expect(state.character?.hp).toBe(75);
    expect(messages[0]).toMatchObject({ key: "battle.fleeFailed", params: { roll: 10 } });
    expect(state.log.map((m) => m.key)).toEqual(["log.fleeFailed", "battle.hit"]);
  });

  it("enemy first: the enemy strikes before the escape", () => {
    const { state, messages } = step(inBattle("slime", {}, false), { type: "flee" }, seq(d(11), d(1), d(11)));
    expect(messages.map((m) => m.key)).toEqual(["battle.hit", "battle.flee.1", "battle.flee.2"]);
    expect(state.phase.kind).toBe("explore");
    expect(state.character?.hp).toBe(75);
  });

  it("defeat: wakes up in the room of the last camp", () => {
    const s0 = { ...inBattle("orc", { hp: 1 }), room: "null_nave" as const, respawn: "cache_shrine" as const };
    const { state, messages } = step(s0, { type: "attack" }, hits());
    expect(state.room).toBe("cache_shrine");
    expect(state.respawn).toBe("cache_shrine");
    expect(messages.at(-1)).toMatchObject({ key: "battle.defeat.2", params: { room: { ref: "room", id: "cache_shrine" } } });
  });

  it("blocks non-battle actions mid-battle", () => {
    const s0 = inBattle("slime");
    expect(step(s0, { type: "move", to: "prompt_plaza" }, never).state).toBe(s0);
  });
});

describe("battle: weapon bonuses", () => {
  const damage = { count: 0, sides: 0, bonus: 4 };

  it("a weapon can crit below 20", () => {
    const bow = { id: "bow", damage, crit: 17 };
    const first = (roll: number) => step(inBattle("slime", { weapon: bow }), { type: "attack" }, seq(d(roll), d(1))).messages[0];
    expect(first(17)).toMatchObject({ key: "battle.crit", params: { roll: 17, crit: 17 } });
    expect(first(16)).toMatchObject({ key: "battle.hit" });
  });

  it("a weapon's DEF helps its wielder dodge", () => {
    // hero: hit; enemy: attack 11, hero's dodge roll 15 + DEF 1 + 4 = 20
    const roll = () => seq(d(11), d(1), d(11), d(15));
    const last = (weapon: Weapon) => step(inBattle("slime", { weapon }), { type: "attack" }, roll()).messages[1];
    expect(last({ id: "dagger", damage, defense: 4 })).toMatchObject({ key: "battle.dodge", params: { defense: 5 } });
    expect(last({ id: "dagger", damage })).toMatchObject({ key: "battle.hit", params: { defense: 1 } });
  });
});

describe("battle: regeneration", () => {
  const hurt = (hp: number) => {
    const s = inBattle("troll");
    if (s.phase.kind !== "battle") throw new Error("not in battle");
    return { ...s, phase: { ...s.phase, enemies: s.phase.enemies.map((e) => ({ ...e, hp })) } };
  };
  const missBoth = () => seq(d(1));

  it("a troll recovers 3% of its HP before acting, never above the max", () => {
    const r = step(hurt(50), { type: "attack" }, missBoth());
    expect(r.messages.map((m) => m.key)).toEqual(["battle.miss", "battle.regenerates", "battle.miss"]);
    expect(r.state.phase).toMatchObject({ enemies: [{ hp: 53 }] });
    expect(step(hurt(104), { type: "attack" }, missBoth()).state.phase).toMatchObject({ enemies: [{ hp: 105 }] });
    expect(step(hurt(105), { type: "attack" }, missBoth()).messages).toHaveLength(2);
  });

  it("fire stops the next regeneration only", () => {
    const s0 = hurt(100);
    const mage = { ...s0, character: createCharacter("Ada", "mage") };
    const keys = (r: { messages: { key: string }[] }) => r.messages.map((m) => m.key);
    const burned = step(mage, { type: "cast", spell: "firebolt" }, seq(0, 0, d(1)));
    expect(keys(burned)).toEqual(["battle.spell.hit", "battle.burned", "battle.miss"]);
    expect(burned.state.phase).toMatchObject({ enemies: [{ hp: 88 }] });
    expect(keys(step(burned.state, { type: "attack" }, missBoth()))).toEqual(["battle.miss", "battle.regenerates", "battle.miss"]);
    // Magic Missile isn't fire
    expect(keys(step(mage, { type: "cast", spell: "magic_missile" }, seq(0, 0, 0, 0, 0, 0, d(1))))).toContain("battle.regenerates");
  });

  it("a fallen troll stays down", () => {
    expect(step(hurt(1), { type: "attack" }, hits()).state.phase.kind).toBe("explore");
  });
});
