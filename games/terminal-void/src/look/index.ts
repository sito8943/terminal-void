// How Terminal Void looks and sounds (`@terminal-void/game/look`). The rules never need it.

import type { GameLook } from "@terminal-void/look";
import { APP } from "./app";
import { SRD_ATTRIBUTION } from "./credits";
import { SPELL_ELEMENTS } from "./elements";
import { PICTURES } from "./pictures";
import { en } from "./texts/en";
import { es } from "./texts/es";

export const LOOK: GameLook = {
  ...APP,
  defaultLang: "en",
  texts: { en, es },
  pictures: PICTURES,
  spellElements: SPELL_ELEMENTS,
  // The mage attacks with spells: they go first, so Attack isn't hit by mistake.
  battleOrder: { mage: ["spells", "attack"] },
  options: { default: "both", log: "icon", help: "icon", save: "icon", mainMenu: "icon" },
  credits: [SRD_ATTRIBUTION],
};
export type * from "./types";
