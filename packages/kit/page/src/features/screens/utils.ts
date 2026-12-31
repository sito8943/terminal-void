import { OPTION_LABELS } from "@terminal-void/web/options";
import type { Path } from "@/shared/lib";
import { LABELS_OF_OPTION, SCREENS } from "./constants";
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

/** The app's own label of a button, in a language: what players read when the game writes none. */
export const appLabel = (key: string, lang: string | null): string | undefined => {
  const all: Readonly<Record<string, Readonly<Record<string, string>>>> = OPTION_LABELS;
  return all[lang ?? ""]?.[key] ?? all.en?.[key];
};

/** The labels of an option: its own id, or the ones it has instead. */
export const labelKeysOf = (id: string): readonly string[] => LABELS_OF_OPTION[id] ?? [id];

/** The game's own colors, for the previews. */
export const colorsOf = (colors: Record<string, unknown> | undefined): Record<string, string> =>
  Object.fromEntries(["bg", "fg", "dim", "accent", "story"].flatMap((key) => (typeof colors?.[key] === "string" ? [[`--game-${key}`, colors[key]]] : [])));
