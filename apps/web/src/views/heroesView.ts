import type { Locale } from "../lang";
import { raceOf } from "../lib/engine";
import { SCREENS } from "../lib/screens";
import type { Hero } from "../lib/session/types";
import type { Option, ScreenView } from "./types";
import { backOption, heroDetail, portraitOf } from "./utils";

const heroOption = (t: Locale, { game }: Hero, effect: Option["effect"]): Option => ({
  label: game.character?.name ?? "",
  detail: heroDetail(t, game),
  portrait: portraitOf(raceOf(game.character?.race)?.id),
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
      { label: t.ui.options.newGame, icon: "newGame", effect: { kind: "newGame" } },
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
    portrait: portraitOf(raceOf(c?.race)?.id),
    lines: c ? [t.ui.lines.willBeLost(c.name, c.level), t.ui.lines.areYouSure] : [],
    options: [
      { label: t.ui.options.confirmYes, effect: { kind: "deleteHero", slot } },
      { label: t.ui.options.confirmNo, effect: { kind: "go", screen: SCREENS.heroes } },
    ],
    startAt: 1,
  };
}
