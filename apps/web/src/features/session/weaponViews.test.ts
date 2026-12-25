import { describe, expect, it } from "vitest";
import { createCharacter, createWeapon } from "@/shared/lib/engine";
import { LOCALES } from "@/lang";
import { SCREENS } from "@/shared/lib/screens";
import { boughtView } from "@/features/shop";
import { characterView } from "@/features/hero";
import { inventoryView } from "@/features/shop";
import { shopView } from "@/features/shop";
import { matchCommand } from "@/shared/views/utils";

const hero = { ...createCharacter("Ada", "warrior"), spareWeapons: [createWeapon("axe")] };

describe("weapon bag", () => {
  it("the inventory shows the equipped weapon and equips the others", () => {
    const view = inventoryView(LOCALES.en, hero);
    expect(view.lines).toContain("Equipped: Sword · 1d8 (1–8) slashing");
    expect(matchCommand(view, "equip axe")).toMatchObject({
      label: "Equip Axe · 1d10 (1–10) slashing",
      detail: "Average damage 5.5; the equipped one does 4.5",
      effect: { action: { type: "equip", id: "axe" } },
    });
  });

  it("after buying a weapon the shop asks whether to equip it", () => {
    const buy = matchCommand(shopView(LOCALES.en, createCharacter("Ada", "warrior")), "axe");
    expect(buy?.effect).toMatchObject({ kind: "action", next: SCREENS.bought });
    const view = boughtView(LOCALES.es, hero);
    expect(view.question).toBe("¿La equipas ahora?");
    expect(view.options.map((o) => o.effect)).toEqual([
      { kind: "action", action: { type: "equip", id: "axe" }, next: SCREENS.shop },
      { kind: "go", screen: SCREENS.shop },
    ]);
  });

  it("the boss's reward: title on the sheet, weapon in the bag but not in the shop, which keeps other damage types", () => {
    const winner = { ...hero, defeatedEnemies: ["wight"], spareWeapons: [createWeapon("vorpal_sword")] };
    expect(characterView(LOCALES.en, winner).lines).toContain("Title: Wight slayer");
    expect(characterView(LOCALES.es, winner).lines).toContain("Título: Cazatumularios");
    expect(characterView(LOCALES.en, hero).lines.join()).not.toContain("Title");
    expect(matchCommand(inventoryView(LOCALES.en, winner), "equip vorpal")?.label).toBe("Equip Vorpal Sword · 1d10 (1–10) slashing, +3 magic, crit 18+");
    const shop = shopView(LOCALES.en, winner).options.map((o) => o.label).join();
    expect(shop).not.toMatch(/Sell|Axe/);
    expect(shop).toMatch(/War Hammer.*Mace of Disruption/);
  });

  it("potions don't ask", () => {
    expect(matchCommand(shopView(LOCALES.en, hero), "potion")?.effect).not.toHaveProperty("next");
  });

  it("the shop buys the weapons in the bag, never the equipped one", () => {
    const sales = shopView(LOCALES.en, hero).options.filter((o) => o.label.startsWith("Sell"));
    expect(sales).toEqual([{ label: "Sell Axe   +40 g", effect: { kind: "action", action: { type: "sell", id: "axe" } } }]);
  });
});
