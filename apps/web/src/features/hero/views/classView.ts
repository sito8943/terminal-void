import { armorClass } from "@terminal-void/engine";
import { resolveName, type Locale } from "@/lang";
import { createCharacter, isCaster } from "@/shared/lib/engine";
import { GAME } from "@/shared/lib/game";
import { SCREENS } from "@/shared/lib/screens";
import { stepBefore } from "@/shared/lib/session/steps";
import type { Option, ScreenView } from "@/shared/views/types";
import { backOption, portraitOf, weaponLabel } from "@/shared/views/utils";

/** The numbers already count the race picked before. */
export function classView(t: Locale, race?: string, gender?: string): ScreenView {
  return {
    title: t.ui.titles.class,
    tone: "good",
    lines: [...t.ui.lines.classStory],
    options: [
      ...Object.keys(GAME.classes).map<Option>((key) => {
      const c = createCharacter("", key, race, gender);
      const gear = isCaster(c) ? `${weaponLabel(t, c.weapon)}, ${t.ui.sheet.manaAmount(c.mp)}` : weaponLabel(t, c.weapon);
      return {
        label: t.ui.sheet.classOption(resolveName(t, { ref: "class", id: key, gender }), c.hp, armorClass(c), gear),
        portrait: portraitOf("classes", key, gender),
        effect: { kind: "pickClass", classKey: key },
      };
    }),
      backOption(t, stepBefore(SCREENS.class)),
    ],
  };
}
