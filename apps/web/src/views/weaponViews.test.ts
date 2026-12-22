import { describe, expect, it } from "vitest";
import { createCharacter, createWeapon } from "@terminal-void/engine";
import { LOCALES } from "../lang";
import { SCREENS } from "../lib/screens";
import { boughtView } from "./boughtView";
import { characterView } from "./characterView";
import { inventoryView } from "./inventoryView";
import { shopView } from "./shopView";
import { matchCommand } from "./utils";

const hero = { ...createCharacter("Ada", "warrior"), spareWeapons: [createWeapon("axe")] };

describe("weapon bag", () => {
  it("the inventory shows the equipped weapon and equips the others", () => {
    const view = inventoryView(LOCALES.en, hero);
    expect(view.lines).toContain("Equipped: Sword (1d8+1)");
    expect(matchCommand(view, "equip axe")).toMatchObject({
      label: "Equip Axe (1d10+2)",
      detail: "Average damage 7.5; the equipped one does 5.5",
      effect: { action: { type: "equip", id: "axe" } },
    });
  });

  it("after buying a weapon the shop asks whether to equip it", () => {
    const buy = matchCommand(shopView(LOCALES.en, createCharacter("Ada", "warrior")), "axe");
    expect(buy?.effect).toMatchObject({ kind: "action", then: SCREENS.bought });
    const view = boughtView(LOCALES.es, hero);
    expect(view.question).toBe("¿La equipas ahora?");
    expect(view.options.map((o) => o.effect)).toEqual([
      { kind: "action", action: { type: "equip", id: "axe" }, then: SCREENS.shop },
      { kind: "go", screen: SCREENS.shop },
    ]);
  });

  it("the Lich's reward: title on the sheet, weapon in the bag but not in the shop", () => {
    const winner = { ...hero, defeatedEnemies: ["lich"], spareWeapons: [createWeapon("vorpal_sword")] };
    expect(characterView(LOCALES.en, winner).lines).toContain("Title: Lich slayer");
    expect(characterView(LOCALES.es, winner).lines).toContain("Título: Cazaliches");
    expect(characterView(LOCALES.en, hero).lines.join()).not.toContain("Title");
    expect(matchCommand(inventoryView(LOCALES.en, winner), "equip vorpal")?.label).toBe("Equip Vorpal Sword (2d10+4, crit 18+)");
    expect(shopView(LOCALES.en, winner).options.map((o) => o.label).join()).not.toMatch(/Sell|Axe|Hammer/);
  });

  it("potions don't ask", () => {
    expect(matchCommand(shopView(LOCALES.en, hero), "potion")?.effect).not.toHaveProperty("then");
  });

  it("the shop buys the weapons in the bag, never the equipped one", () => {
    const sales = shopView(LOCALES.en, hero).options.filter((o) => o.label.startsWith("Sell"));
    expect(sales).toEqual([{ label: "Sell Axe   +40 g", effect: { kind: "action", action: { type: "sell", id: "axe" } } }]);
  });
});
