import type { Path } from "@/shared/lib";
import { SCREENS } from "./constants";
import type { Screen } from "./types";

/** Whether a text is one of a screen's: its place, or something under a place that ends in ".". */
export const isOn = ({ texts }: Pick<Screen, "texts">, path: Path): boolean => {
  const place = path.join(".");
  return texts.some((own) => (own.endsWith(".") ? place.startsWith(own) : place === own || place.startsWith(`${own}.`)));
};

/** The screen a text of `words` or `story` is shown on; none for the texts of things, or for one no screen knows yet. */
export const screenOf = (path: Path, screens: readonly Screen[] = SCREENS): Screen | undefined => screens.find((screen) => isOn(screen, path));

/** The screens that lead to one. */
export const screensTo = (id: string, screens: readonly Screen[] = SCREENS): Screen[] => screens.filter(({ goes }) => goes.some(({ to }) => to === id));
