import type { GameData } from "@terminal-void/engine";
import type { GameLook } from "@terminal-void/look";
import { GAME, LOOK } from "@/shared/lib/game";
import { SCREENS, type Screen } from "@/shared/lib/screens";

const hasRows = (table: object | undefined): boolean => Object.keys(table ?? {}).length > 0;

/** What a new hero is asked, in order: only what the game has, and the name first or last, as it says. */
export function newHeroSteps({ races, genders }: Pick<GameData, "races" | "genders">, { nameLast = false }: Pick<GameLook, "nameLast">): readonly Screen[] {
  const picks = [...(hasRows(races) ? [SCREENS.race] : []), ...(hasRows(genders) ? [SCREENS.gender] : []), SCREENS.class];
  return nameLast ? [...picks, SCREENS.name] : [SCREENS.name, ...picks];
}

const STEPS = newHeroSteps(GAME, LOOK);

export const FIRST_STEP: Screen = STEPS[0] ?? SCREENS.name;

/** Where Back goes from a step: the one before, or the title before the first. */
export const stepBefore = (screen: Screen): Screen => STEPS[STEPS.indexOf(screen) - 1] ?? SCREENS.title;

/** The one after a screen. Undefined after the last: the hero is ready. */
export const stepAfter = (screen: Screen): Screen | undefined => STEPS[STEPS.indexOf(screen) + 1];
