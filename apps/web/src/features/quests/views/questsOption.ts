import type { GameData } from "@terminal-void/engine";
import type { Locale } from "@/lang";
import { GAME } from "@/shared/lib/game";
import { SCREENS } from "@/shared/lib/screens";
import type { Option } from "@/shared/views/types";

/** The way into the journal; nothing in a game without quests. */
export const questsOption = (t: Locale, data: GameData = GAME): Option[] =>
  Object.keys(data.quests ?? {}).length > 0 ? [{ label: t.ui.options.quests, icon: "quests", effect: { kind: "go", screen: SCREENS.quests } }] : [];
