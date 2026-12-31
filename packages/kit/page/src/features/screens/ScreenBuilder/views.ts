import { SCREEN_GROUPS, type BoxLook } from "@terminal-void/look";
import { SHARED_BACKGROUNDS } from "@/features/screens/constants";
import { nameOf } from "@/features/screens/ScreensView/utils";
import type { Screen } from "@/features/screens/types";
import { appLabel, isOn, labelKeysOf, LABELS_AT } from "@/features/screens/utils";
import { optionName } from "@/lang";
import { isTable, nameIn, partsOf, rowAt, sizeIn, usualSize, type Menus, type Project } from "@/shared/lib";
import { MENU_SCREEN, SAMPLE_LINES } from "./constants";
import type { OptionView } from "./types";
import { pictureBehind } from "./utils";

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

const textOf = (value: unknown): string | undefined => (typeof value === "string" && value !== "" ? value : undefined);

/** The screens of the app one of the studio's screens shows in turn: a shared picture is none of them. */
export const stepsOf = ({ backgrounds }: Screen): string[] => backgrounds.filter((id) => !SHARED_BACKGROUNDS.includes(id));

/** A few lines of the screen's texts: the story of the step shown, when it has one of its own. */
export function linesOf({ editing }: Project, screen: Screen, step: string | undefined, title: string): string[] {
  const rows = editing.texts.filter(({ path }) => path[0] !== "content" && !LABELS_AT.every((key, i) => path[i] === key) && isOn(screen, path));
  const ofStep = rows.filter(({ path }) => path.at(-1) === `${step}Story`);
  const story = rows.filter(({ path }) => path[0] === "story");
  const shown = ofStep.length > 0 ? ofStep : story.length > 0 ? story : rows;
  // Not the ones with a blank to fill, nor the one the panel is already titled with.
  const lines = shown.flatMap(({ values }) => [values[editing.lang ?? ""]].flat()).flatMap((line) => textOf(line) ?? []).filter((line) => !line.includes("{") && line !== title);
  return [...new Set(lines)].slice(0, SAMPLE_LINES);
}

const tableOf = (value: unknown): Record<string, unknown> => (isTable(value) ? value : {});

/** The room new heroes start in, and where it is: the place the preview shows. */
function startOf({ editing: { data } }: Project) {
  const room = String(tableOf(data.game).startRoom ?? "");
  const scenario = String(tableOf(tableOf(data.rooms)[room]).scenario ?? "");
  return { room, scenario, area: String(tableOf(tableOf(data.scenarios)[scenario]).area ?? "") };
}

/** The panel's title: the room on the game menu, else the screen's. */
export function titleOf(project: Project, screen: Screen, step: string | undefined): string {
  const { texts, lang } = project.editing;
  if (screen.id === MENU_SCREEN) return nameIn(texts, lang, "rooms", startOf(project).room);
  return textOf(rowAt(texts, ["words", "ui", "titles", step ?? screen.id]).values[lang ?? ""]) ?? nameOf(screen.id);
}

export function backgroundOf(project: Project, menus: Menus, screen: Screen, step: string | undefined): string | undefined {
  const groups: Readonly<Record<string, readonly string[]>> = SCREEN_GROUPS;
  const group = Object.keys(groups).find((id) => groups[id]?.includes(step ?? ""));
  return pictureBehind({ screen, step, group, place: startOf(project), pictures: project.editing.pictures, black: menus.blackScreens });
}

/** A box as the game has it. */
export const styleOf = (box: BoxLook | undefined) => ({ background: box?.background, borderRadius: box?.radius });

/** The texts of things say which one they are of. */
export const labelOf = ({ id, label }: { id?: string | undefined; label: string }): string => [id, label].filter(Boolean).join(" · ");
