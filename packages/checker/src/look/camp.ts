import { SCREEN_IDS } from "@terminal-void/look";
import { suggestion, warning } from "../report";
import type { Problem } from "../types";
import { CAMP_OPTIONS, HIDEABLE_OPTIONS } from "./constants";
import type { Subject } from "./types";

/** What the game keeps for the camp: only options the camp has, or the player would lose them. */
export function campOnly({ look }: Subject): Problem[] {
  const list = look.campOnly;
  if (list === undefined) return [];
  if (!Array.isArray(list)) return [warning("campOnly", 'It has to be a list, like ["save", "log"].')];
  return list.flatMap((id: unknown, i) =>
    typeof id === "string" && CAMP_OPTIONS.includes(id) ? [] : [warning(`campOnly[${i}]`, `"${String(id)}" can't be kept for the camp, so it stays in the menu. ${suggestion(String(id), CAMP_OPTIONS)}`)],
  );
}

/** What the game takes out of the menus: only options it can do without. */
export function hiddenOptions({ look }: Subject): Problem[] {
  const list = look.hiddenOptions;
  if (list === undefined) return [];
  if (!Array.isArray(list)) return [warning("hiddenOptions", 'It has to be a list, like ["log"].')];
  return list.flatMap((id: unknown, i) =>
    typeof id === "string" && HIDEABLE_OPTIONS.includes(id) ? [] : [warning(`hiddenOptions[${i}]`, `"${String(id)}" can't be hidden, so it stays in the menus. ${suggestion(String(id), HIDEABLE_OPTIONS)}`)],
  );
}

/** Screens with no picture: only ids of the app's screens. */
export function blackScreens({ look }: Subject): Problem[] {
  const list = look.blackScreens;
  if (list === undefined) return [];
  if (!Array.isArray(list)) return [warning("blackScreens", 'It has to be a list, like ["character", "inventory"].')];
  return list.flatMap((id: unknown, i) =>
    typeof id === "string" && (SCREEN_IDS as readonly string[]).includes(id) ? [] : [warning(`blackScreens[${i}]`, `"${String(id)}" is not a screen of the app, so nothing changes. ${suggestion(String(id), SCREEN_IDS)}`)],
  );
}

/** The things of the look that are only yes or no. */
export const switches = ({ look }: Subject): Problem[] =>
  ["autoSave", "nameLast"].filter((key) => look[key] !== undefined && typeof look[key] !== "boolean").map((key) => warning(key, "It has to be true or false."));
