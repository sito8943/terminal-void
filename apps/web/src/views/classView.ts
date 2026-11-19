import { CLASS_KEYS, CLASSES, STARTER_WEAPONS, WEAPONS } from "@terminal-void/engine";
import { t } from "../lang";
import type { ScreenView } from "./types";

export function classView(): ScreenView {
  return {
    title: t.titles.class,
    tone: "good",
    lines: [...t.lines.classStory],
    options: CLASS_KEYS.map((key) => {
      const s = CLASSES[key];
      const weapon = WEAPONS[STARTER_WEAPONS[key]].name;
      return {
        label: `${s.name.padEnd(8)} HP ${String(s.hp).padEnd(4)} ATK ${String(s.atk).padEnd(3)} DEF ${String(s.defense).padEnd(2)} ${weapon}`,
        effect: { kind: "create", classKey: key },
      };
    }),
  };
}
