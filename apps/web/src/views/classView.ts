import { CLASS_KEYS, CLASSES, STARTER_WEAPONS } from "@terminal-void/engine";
import type { Locale } from "../lang";
import type { ScreenView } from "./types";

export function classView(t: Locale): ScreenView {
  return {
    title: t.ui.titles.class,
    tone: "good",
    lines: [...t.ui.lines.classStory],
    options: CLASS_KEYS.map((key) => {
      const s = CLASSES[key];
      const weapon = t.content.weapons[STARTER_WEAPONS[key]];
      return {
        label: t.ui.sheet.classOption(t.content.classes[key], s.hp, s.atk, s.defense, weapon),
        effect: { kind: "create", classKey: key },
      };
    }),
  };
}
