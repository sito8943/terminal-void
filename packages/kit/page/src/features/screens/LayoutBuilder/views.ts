import type { BoxLook } from "@terminal-void/look";
import { SAMPLE_LINES, PREVIEW_SCREEN } from "./constants";
import { SCREENS } from "@/features/screens/constants";
import { appLabel, isOn, labelKeysOf, LABELS_AT } from "@/features/screens/utils";
import { optionName } from "@/lang";
import { partsOf, rowAt, sizeIn, usualSize, type Menus, type Project } from "@/shared/lib";
import type { OptionView } from "./types";

/** An option as the preview draws it: the game's words and icon, or the app's. */
export function optionViewOf(id: string, { editing }: Project, menus: Menus): OptionView {
  const parts = partsOf(menus.options?.[id]);
  const usual = typeof menus.options?.default === "string" ? menus.options.default : "text";
  const key = labelKeysOf(id)[0] ?? id;
  const written = rowAt(editing.texts, [...LABELS_AT, key]).values[editing.lang ?? ""];
  return {
    id,
    says: typeof written === "string" && written !== "" ? written : (appLabel(key, editing.lang) ?? optionName(id)),
    show: parts.show ?? usual,
    wide: parts.wide === true,
    icon: parts.icon ?? menus.icons[id] ?? [],
    picture: editing.pictures.icons?.[id],
    size: sizeIn(parts.size) ?? sizeIn(menus.options?.size) ?? usualSize,
  };
}

/** A few lines of the menu's own story, for the history. */
export function linesOf({ editing }: Project): string[] {
  const screen = SCREENS.find(({ id }) => id === PREVIEW_SCREEN);
  if (!screen) return [];
  const lines = editing.texts.filter(({ path }) => path[0] === "story" && isOn(screen, path)).flatMap(({ values }) => [values[editing.lang ?? ""]].flat());
  return [...new Set(lines.filter((line): line is string => typeof line === "string" && line !== ""))].slice(0, SAMPLE_LINES);
}

/** The picture behind the menu: its own, or a place's; none when the screen is black. */
export function backgroundOf({ editing }: Project, menus: Menus): string | undefined {
  if (menus.blackScreens?.includes("menu")) return undefined;
  return editing.pictures.screens?.menu ?? Object.values(editing.pictures.areas ?? {})[0];
}

/** A box as the game has it. */
export const styleOf = (box: BoxLook | undefined) => ({ background: box?.background, borderRadius: box?.radius });
