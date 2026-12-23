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
  // The title and the game menu are icons, but for the ways out of the room, and the one that starts the game.
  options: {
    default: "both",
    ...{ walk: { wide: true }, leave: { wide: true }, boss: { wide: true } },
    ...{ heroes: "icon", newGame: "icon", settings: "icon", credits: "icon" },
    ...{ camp: "icon", map: "icon", character: "icon", inventory: "icon", shop: "icon", log: "icon", help: "icon", save: "icon", mainMenu: "icon" },
  },
  campOnly: ["character", "inventory", "log", "save"],
  autoSave: true,
  credits: [SRD_ATTRIBUTION],
};
export type * from "./types";
