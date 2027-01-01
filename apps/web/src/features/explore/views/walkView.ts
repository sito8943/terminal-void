import type { Direction, GameState } from "@terminal-void/engine";
import type { Locale } from "@/lang";
import { SCREENS } from "@/shared/lib/screens";
import type { Option, ScreenView } from "@/shared/views/types";
import { backOption } from "@/shared/views/utils";
import { waysOut } from "./utils";

/** "Where to?": the exits without a direction, to pick one by number or by the room's name, and Back. */
export function walkView(t: Locale, game: GameState, directionTo?: (to: string) => Direction | undefined): ScreenView {
  const ways = waysOut(t, game, directionTo)
    .filter(({ directed }) => !directed)
    // Once there, the game menu of that room.
    // Under "Where to?" the room's name says enough; the history still says "Walk to …".
    .map(({ option, place }) => ({ place, option: { ...option, label: place, echo: option.label, effect: { ...option.effect, next: SCREENS.menu } } as Option }));
  return {
    title: t.ui.titles.walk,
    tone: "info",
    lines: [],
    options: [...ways.map(({ option }) => option), backOption(t)],
    // "walk to …" typed here works too.
    shortcuts: ways.map(({ option }) => ({ ...option, label: option.echo ?? option.label })),
  };
}
