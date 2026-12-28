import type { Character } from "@terminal-void/engine";
import { resolveName, type Locale } from "@/lang";
import { sellPrice, shopOffers } from "@/shared/lib/engine";
import { SCREENS } from "@/shared/lib/screens";
import type { Option, ScreenView } from "@/shared/views/types";
import { backOption, buyAction, itemPicture, offerText, weaponStats } from "@/shared/views/utils";

/** The shop of a room: only what its NPCs sell, if the game has NPC shops (without `room`: all). */
export function shopView(t: Locale, c: Character, room?: string): ScreenView {
  const { sheet } = t.ui;
  const offers: Option[] = shopOffers(c, room).map((o) => ({
    label: sheet.shopOption(...offerText(t, o), o.price),
    // Weapons you own are never on offer, so only what goes in the bag is counted.
    ...(o.item.type !== "weapon" && { detail: sheet.owned(c.inventory.filter((i) => i.id === o.item.id).length) }),
    picture: itemPicture(o.item.id),
    echo: offerText(t, o)[0],
    effect: { kind: "action", action: buyAction(o), ...(o.item.type === "weapon" && { next: SCREENS.bought }) },
  }));
  const sales: Option[] = c.spareWeapons.flatMap((w) => {
    const price = sellPrice(w);
    if (price === null) return [];
    return [{ label: sheet.sellOption(resolveName(t, { ref: "item", id: w.id }), price), picture: itemPicture(w.id), effect: { kind: "action", action: { type: "sell", id: w.id } } }];
  });
  return {
    title: t.ui.titles.shop,
    tone: "warn",
    lines: [sheet.goldWeapon(c.gold, resolveName(t, { ref: "item", id: c.weapon.id }), weaponStats(t, c.weapon))],
    options: [...offers, ...sales, backOption(t)],
  };
}
