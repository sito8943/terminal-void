import { CLASS_KEYS, CLASSES, SPELL_KEYS, SPELLS, STARTER_WEAPONS, WEAPONS } from "@terminal-void/engine";
import type { Locale } from "../lang";
import type { ScreenView } from "./types";
import { weaponStats } from "./utils";

export function classView(t: Locale): ScreenView {
  return {
    title: t.ui.titles.class,
    tone: "good",
    lines: [...t.ui.lines.classStory],
    options: CLASS_KEYS.map((key) => {
      const s = CLASSES[key];
      const starter = STARTER_WEAPONS[key];
      const weapon = `${t.content.weapons[starter]} (${weaponStats(t, WEAPONS[starter])})`;
      const caster = SPELL_KEYS.some((k) => SPELLS[k].class === key);
      const gear = caster ? `${weapon}, ${t.ui.sheet.manaAmount(s.mp)}` : weapon;
      return {
        label: t.ui.sheet.classOption(t.content.classes[key], s.hp, s.atk, s.defense, gear),
        effect: { kind: "create", classKey: key },
      };
    }),
  };
}
