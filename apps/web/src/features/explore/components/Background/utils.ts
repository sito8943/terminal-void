import { entryOf } from "@terminal-void/engine";
import { SCREEN_GROUPS, type AreaPicture } from "@terminal-void/look";
import { LOOK } from "@/shared/lib/game";
import { SCREENS } from "@/shared/lib/screens";
import type { BackgroundProps } from "./types";

type Chosen = { key: string; picture: AreaPicture };

/** The group a screen's shared picture is of (`newHero` for the steps of a new hero). */
const groupOf = (screen: string): string | undefined => Object.entries(SCREEN_GROUPS).find(([, members]) => (members as readonly string[]).includes(screen))?.[0];

/**
 * The picture behind the screen. While exploring (the menu) the place comes first, then the menu's own; on any other screen
 * its own comes first, then its group's (all the steps of a new hero share one), then the place's. Each place: its scenario's, else its area's. Fights show the place's. A black screen (`blackScreens` in the look) shows none, unless fighting.
 */
export function chosenBackground({ screen, place, fighting }: BackgroundProps): Chosen | undefined {
  const pictures = LOOK.pictures;
  const own = entryOf(pictures.screens ?? {}, screen);
  const group = groupOf(screen);
  const shared = group === undefined ? undefined : entryOf(pictures.screens ?? {}, group);
  // The group's key is the same on each of its screens, so the fade doesn't replay between steps.
  const fromScreen: Chosen | undefined = own?.src !== undefined ? { key: `screen:${screen}`, picture: own } : group !== undefined && shared?.src !== undefined ? { key: `screen:${group}`, picture: shared } : undefined;
  const scenario = place === undefined ? undefined : entryOf(pictures.scenarios ?? {}, place.scenario);
  const area = place === undefined ? undefined : entryOf(pictures.areas, place.area);
  const fromPlace: Chosen | undefined =
    place === undefined ? undefined : scenario?.src !== undefined ? { key: `scenario:${place.scenario}`, picture: scenario } : area?.src !== undefined ? { key: place.area, picture: area } : undefined;
  if (fighting) return fromPlace;
  if (LOOK.blackScreens?.includes(screen)) return undefined;
  return screen === SCREENS.menu ? (fromPlace ?? fromScreen) : (fromScreen ?? fromPlace);
}
