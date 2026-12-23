import { suggestion, warning } from "../report";
import type { Problem } from "../types";
import { CAMP_OPTIONS } from "./constants";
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

export function autoSave({ look }: Subject): Problem[] {
  return look.autoSave === undefined || typeof look.autoSave === "boolean" ? [] : [warning("autoSave", "It has to be true or false.")];
}
