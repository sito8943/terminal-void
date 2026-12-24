import type { Locale } from "@/lang";
import { SCREENS } from "@/shared/lib/screens";
import { allDice, DICE_CATEGORIES, type DiceVisibility } from "@/shared/lib/settings";
import type { Effect, ScreenView } from "@/shared/views/types";
import { backOption } from "@/shared/views/utils";

const set = (value: DiceVisibility): Effect => ({ kind: "setting", change: { key: "dice", value } });

/** Which dice details the history shows. */
export function diceDetailsView(t: Locale, dice: DiceVisibility): ScreenView {
  const texts = t.ui.settings;
  return {
    title: t.ui.titles.diceDetails,
    tone: "info",
    lines: [],
    cursorKey: SCREENS.diceDetails,
    options: [
      { label: texts.showAll, effect: set(allDice(true)) },
      { label: texts.hideAll, effect: set(allDice(false)) },
      ...DICE_CATEGORIES.map((c) => ({ label: texts.diceKind(texts.kinds[c], dice[c]), effect: set({ ...dice, [c]: !dice[c] }) })),
      backOption(t, SCREENS.settings),
    ],
  };
}
