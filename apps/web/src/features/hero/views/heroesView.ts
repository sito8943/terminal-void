import type { Locale } from "@/lang";
import { SCREENS } from "@/shared/lib/screens";
import type { Hero } from "@/shared/lib/session/types";
import type { Option, ScreenView } from "@/shared/views/types";
import { backOption, heroDetail, heroPortrait } from "@/shared/views/utils";

const heroOption = (t: Locale, { game }: Hero, effect: Option["effect"]): Option => ({
  label: game.character?.name ?? "",
  detail: heroDetail(t, game),
  portrait: heroPortrait(game.character),
  effect,
});

/** Every hero, to go on with any of them. */
export function heroesView(t: Locale, heroes: readonly Hero[]): ScreenView {
  return {
    title: t.ui.titles.heroes,
    tone: "info",
    lines: [],
    question: t.ui.lines.pickHero,
    options: [
      ...heroes.map((hero) => heroOption(t, hero, { kind: "playHero", slot: hero.slot })),
      // Among the other options with their names, not alone in the row of icons.
      { label: t.ui.options.newHero, icon: "newGame", show: "both", effect: { kind: "newGame" } },
      ...(heroes.length > 0 ? [{ label: t.ui.options.deleteHero, icon: "delete", effect: { kind: "go", screen: SCREENS.deleteHero } } as const] : []),
      backOption(t, SCREENS.title),
    ],
  };
}

/** The same list, to pick the one to delete. */
export function deleteHeroView(t: Locale, heroes: readonly Hero[]): ScreenView {
  return {
    title: t.ui.titles.deleteHero,
    tone: "bad",
    lines: [],
    question: t.ui.lines.deleteWho,
    options: [...heroes.map((hero) => heroOption(t, hero, { kind: "askDelete", slot: hero.slot })), backOption(t, SCREENS.heroes)],
    // Whoever keeps pressing Enter goes back.
    startAt: heroes.length,
  };
}

export function confirmDeleteView(t: Locale, { slot, game }: Hero): ScreenView {
  const c = game.character;
  return {
    title: t.ui.titles.deleteHero,
    tone: "bad",
    portrait: heroPortrait(c),
    lines: c ? [t.ui.lines.willBeLost(c.name, c.level), t.ui.lines.areYouSure] : [],
    options: [
      { label: t.ui.options.confirmYes, icon: "accept", effect: { kind: "deleteHero", slot } },
      { label: t.ui.options.confirmNo, icon: "decline", effect: { kind: "go", screen: SCREENS.heroes } },
    ],
    startAt: 1,
  };
}
