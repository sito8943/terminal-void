import { entryOf } from "@terminal-void/engine";
import type { AreaPicture } from "@terminal-void/look";
import { LOOK } from "@/shared/lib/game";
import { SCREENS } from "@/shared/lib/screens";
import type { BackgroundProps } from "./types";

type Chosen = { key: string; picture: AreaPicture };

/**
 * The picture behind the screen. While exploring (the menu) the place comes first, then the menu's own; on any other screen
 * its own comes first, then the place's. Each place: its scenario's, else its area's. Fights show the place's. A black screen (`blackScreens` in the look) shows none, unless fighting.
 */
export function chosenBackground({ screen, place, fighting }: BackgroundProps): Chosen | undefined {
  const pictures = LOOK.pictures;
  const own = entryOf(pictures.screens ?? {}, screen);
  const fromScreen: Chosen | undefined = own?.src === undefined ? undefined : { key: `screen:${screen}`, picture: own };
  const scenario = place === undefined ? undefined : entryOf(pictures.scenarios ?? {}, place.scenario);
  const area = place === undefined ? undefined : entryOf(pictures.areas, place.area);
  const fromPlace: Chosen | undefined =
    place === undefined ? undefined : scenario?.src !== undefined ? { key: `scenario:${place.scenario}`, picture: scenario } : area?.src !== undefined ? { key: place.area, picture: area } : undefined;
  if (fighting) return fromPlace;
  if (LOOK.blackScreens?.includes(screen)) return undefined;
  return screen === SCREENS.menu ? (fromPlace ?? fromScreen) : (fromScreen ?? fromPlace);
}
