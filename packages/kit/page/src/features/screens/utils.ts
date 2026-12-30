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

/** The screens that lead to one. */
export const screensTo = (id: string, screens: readonly Screen[] = SCREENS): Screen[] => screens.filter(({ goes }) => goes.some(({ to }) => to === id));

/** The id a song file gets: its name without the type, as letters, digits, "_" and "-". "Main theme.mp3" → "main-theme". */
export const songId = (file: string): string =>
  file
    .replace(/\.[^.]*$/, "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, "-")
    .replace(/^-+|-+$/g, "") || "song";

/** Seconds as m:ss, for a song's clock. */
export function clockOf(seconds: number): string {
  const whole = Math.max(0, Math.floor(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}
