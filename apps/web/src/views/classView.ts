import { armorClass } from "@terminal-void/engine";
import { resolveName, type Locale } from "../lang";
import { createCharacter, isCaster } from "../lib/engine";
import { GAME } from "../lib/game";
import type { ScreenView } from "./types";
import { portraitOf, weaponLabel } from "./utils";

/** The numbers already count the race picked before. */
export function classView(t: Locale, race?: string, gender?: string): ScreenView {
  return {
    title: t.ui.titles.class,
    tone: "good",
    lines: [...t.ui.lines.classStory],
    options: Object.keys(GAME.classes).map((key) => {
      const c = createCharacter("", key, race, gender);
      const gear = isCaster(c) ? `${weaponLabel(t, c.weapon)}, ${t.ui.sheet.manaAmount(c.mp)}` : weaponLabel(t, c.weapon);
      return {
        label: t.ui.sheet.classOption(resolveName(t, { ref: "class", id: key, gender }), c.hp, armorClass(c), gear),
        portrait: portraitOf("classes", key, gender),
        effect: { kind: "pickClass", classKey: key },
      };
    }),
  };
}
