import { armorClass } from "@terminal-void/engine";
import { CLASS_KEYS } from "@terminal-void/game";
import type { Locale } from "../lang";
import { createCharacter, isCaster } from "../lib/engine";
import type { ScreenView } from "./types";
import { weaponLabel } from "./utils";

export function classView(t: Locale): ScreenView {
  return {
    title: t.ui.titles.class,
    tone: "good",
    lines: [...t.ui.lines.classStory],
    options: CLASS_KEYS.map((key) => {
      const c = createCharacter("", key);
      const gear = isCaster(c) ? `${weaponLabel(t, c.weapon)}, ${t.ui.sheet.manaAmount(c.mp)}` : weaponLabel(t, c.weapon);
      return {
        label: t.ui.sheet.classOption(t.content.classes[key], c.hp, armorClass(c), gear),
        effect: { kind: "create", classKey: key },
      };
    }),
  };
}
