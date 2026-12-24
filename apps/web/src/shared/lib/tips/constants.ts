import type { TipId } from "./types";

/** Every tip, the most pressing first: only one is shown per action. */
export const TIP_IDS: readonly TipId[] = ["level", "turn", "encounter", "armor", "magic", "camp"];

/** What a hero past level 1 has surely met already. */
export const BASIC_TIPS: ReadonlySet<TipId> = new Set<TipId>(["encounter", "turn", "armor"]);
