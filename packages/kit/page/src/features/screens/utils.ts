import type { Path } from "@/shared/lib";
import { SCREENS } from "./constants";
import type { Screen } from "./types";

/** Where a game writes over the label of a button. */
export const LABELS_AT = ["words", "ui", "options"] as const;

/** Whether a text is one of a screen's: its place, or something under a place that ends in "."; a button's label, on each screen with that button. */
export const isOn = ({ texts, labels = [] }: Pick<Screen, "texts" | "labels">, path: Path): boolean => {
  const place = path.join(".");
  if (LABELS_AT.every((key, i) => path[i] === key)) return path.length === LABELS_AT.length + 1 && labels.includes(path[LABELS_AT.length] ?? "");
  return texts.some((own) => (own.endsWith(".") ? place.startsWith(own) : place === own || place.startsWith(`${own}.`)));
};

/** The screen a text of `words` or `story` is shown on; none for the texts of things, or for one no screen knows yet. */
export const screenOf = (path: Path, screens: readonly Screen[] = SCREENS): Screen | undefined => screens.find((screen) => isOn(screen, path));

/** The hero screens with the name asked after the class: Home goes to the race, the class to the name, the name to where the class went; the columns from the race to the class move one to the left and the name takes the class's. Off: the screens as they are. */
export function withNameLast(screens: readonly Screen[], nameLast: boolean | null | undefined): readonly Screen[] {
  const name = screens.find(({ id }) => id === "name");
  const last = screens.find(({ id }) => id === "class");
  const first = name?.goes[0]?.to;
  if (nameLast !== true || !name || !last || first === undefined) return screens;
  const [nameColumn] = name.at;
  const [lastColumn] = last.at;
  return screens.map((screen) => {
    if (screen === name) return { ...screen, at: last.at, goes: last.goes };
    if (screen === last) return { ...screen, at: [lastColumn - 1, last.at[1]], goes: [{ to: name.id }] };
    const [column, row] = screen.at;
    const at = screen.flow === "hero" && column > nameColumn && column <= lastColumn ? ([column - 1, row] as const) : screen.at;
    return { ...screen, at, goes: screen.goes.map((way) => (way.to === name.id ? { ...way, to: first } : way)) };
  });
}

const NAME_LAST = withNameLast(SCREENS, true);

/** The screens in the order a game has them: by `look.json`'s `nameLast`. */
export const screensFor = (nameLast: boolean | null | undefined): readonly Screen[] => (nameLast === true ? NAME_LAST : SCREENS);

/** The screens that lead to one. */
export const screensTo = (id: string, screens: readonly Screen[] = SCREENS): Screen[] => screens.filter(({ goes }) => goes.some(({ to }) => to === id));
