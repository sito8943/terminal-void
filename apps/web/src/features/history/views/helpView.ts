import { DEFAULT_ADVANTAGE, harmOf } from "@terminal-void/engine";
import type { HelpNumbers, HelpTopic, Locale } from "@/lang";
import { ambushMax } from "@/shared/lib/engine";
import { GAME } from "@/shared/lib/game";
import { SCREENS } from "@/shared/lib/screens";
import { HELP_TOPICS, WATCH_DIE_PERCENT } from "@/shared/views/constants";
import type { HelpPlace, ScreenView } from "@/shared/views/types";
import { backOption } from "@/shared/views/utils";

/** What the help texts say in numbers, from the game's own rules and spells. */
function helpNumbers(): HelpNumbers {
  const { fumbleRoll, critRoll, fleeTarget, defeatGoldLoss, restAmbushCap, restPerfectRoll, maxLevel, advantage = DEFAULT_ADVANTAGE } = GAME.rules;
  const spells = Object.values(GAME.spells);
  return {
    fumble: fumbleRoll,
    crit: critRoll,
    flee: fleeTarget,
    goldLost: Math.round(defeatGoldLoss * 100),
    firstRisk: ambushMax(0) * WATCH_DIE_PERCENT,
    maxRisk: restAmbushCap * WATCH_DIE_PERCENT,
    perfect: restPerfectRoll,
    maxLevel,
    advantageDice: "dice" in advantage ? advantage.dice : 1,
    advantageBonus: "bonus" in advantage ? advantage.bonus : 0,
    sureSpells: spells.some(({ classes = {}, effects }) => {
      const harm = harmOf(effects);
      return Object.keys(classes).length > 0 && harm !== undefined && !harm.roll && !harm.save;
    }),
    reactionSpells: spells.some((s) => s.reaction),
  };
}

/** Games where no class has spells have nothing to say about magic. */
const topics = (): HelpTopic[] => {
  const magic = Object.values(GAME.spells).some((s) => Object.keys(s.classes ?? {}).some((cls) => cls in GAME.classes));
  return HELP_TOPICS.filter((topic) => topic !== "magic" || magic);
};

/** "How to play": a list of short topics, and each one. `from`: where Back returns to. */
export function helpView(t: Locale, { from, topic }: HelpPlace = { from: SCREENS.title }): ScreenView {
  const { help, titles, options } = t.ui;
  if (topic) {
    const { title, lines } = help.topics[topic];
    return {
      title,
      tone: "info",
      lines: lines(helpNumbers()),
      instant: true,
      fromTop: true,
      options: [{ label: options.back, icon: "back", effect: { kind: "help", from } }],
    };
  }
  return {
    title: titles.help,
    tone: "info",
    lines: [help.intro],
    options: [
      ...topics().map((id) => ({ label: help.topics[id].title, effect: { kind: "help" as const, from, topic: id } })),
      backOption(t, from),
    ],
  };
}
