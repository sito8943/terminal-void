import { SCREEN_GROUPS, type BoxLook } from "@terminal-void/look";
import { TRADE_WITH } from "@terminal-void/web/shop";
import { UPDATE_TEXTS } from "@terminal-void/web/update";
import { SHARED_BACKGROUNDS } from "@/features/screens/constants";
import { nameOf } from "@/features/screens/ScreensView/utils";
import type { Screen } from "@/features/screens/types";
import { appLabel, isOn, labelKeysOf, LABELS_AT } from "@/features/screens/utils";
import { optionName } from "@/lang";
import { isTable, nameIn, partsOf, rowAt, sizeIn, usualSize, type Menus, type Project } from "@/shared/lib";
import { MENU_SCREEN, SAMPLE_LINES } from "./constants";
import type { DialogView, OptionView, Shop } from "./types";
import { pictureBehind, shopOf } from "./utils";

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

/** The story in the history over the panel: the step's own, else the screen's. A screen that tells none shows none. */
export function linesOf({ editing }: Project, screen: Screen, step: string | undefined, title: string): string[] {
  const rows = editing.texts.filter(({ path }) => isOn(screen, path));
  const ofStep = rows.filter(({ path }) => path.at(-1) === `${step}Story`);
  const shown = ofStep.length > 0 ? ofStep : rows.filter(({ path }) => path[0] === "story" || path.at(-1) === "goodbye");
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

/** The game's shop, seen from the room the preview shows. */
export const shopIn = (project: Project): Shop => shopOf(project.editing.data, startOf(project).room);

/** The shop's option where a shop NPC keeps it: named after them, as the game does. */
export function tradeOption(option: OptionView, { editing: { texts, lang } }: Project, npc: string): OptionView {
  const app = lang === "es" ? TRADE_WITH.es : TRADE_WITH.en;
  return { ...option, says: app(nameIn(texts, lang, "npcs", npc)) };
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

/** The dialog of a new version: what the game writes of it, else the app's own words. */
export function dialogOf({ editing: { texts, lang } }: Project, screen: Screen): DialogView {
  const said = (key: string) => rowAt(texts, ["words", "ui", screen.id, key]).values[lang ?? ""];
  const app = lang === "es" ? UPDATE_TEXTS.es : UPDATE_TEXTS.en;
  return {
    title: textOf(said("title")) ?? app.title,
    lines: [said("story")].flat().flatMap((line) => textOf(line) ?? []),
    buttons: [
      { label: textOf(said("now")) ?? app.now, detail: textOf(said("nowDetail")) ?? app.nowDetail(null) },
      { label: textOf(said("later")) ?? app.later, detail: textOf(said("laterDetail")) ?? app.laterDetail },
    ],
  };
}
