// How The Drowned Bell looks and sounds (`@drowned-bell/game/look`). The rules never need it.

import type { GameLook } from "@terminal-void/look";
import { APP } from "./app";
import { GAME_CREDITS, SRD_ATTRIBUTION } from "./credits";
import { SPELL_ELEMENTS } from "./elements";
import { PICTURES } from "./pictures";
import { SOUNDS } from "./sounds";
import { en } from "./texts/en";

export const LOOK: GameLook = {
  ...APP,
  defaultLang: "en",
  texts: { en },
  pictures: PICTURES,
  spellElements: SPELL_ELEMENTS,
  // The lampkeeper fights with spells: they go first.
  battleOrder: { lampkeeper: ["spells", "attack"] },
  sounds: SOUNDS,
  credits: [GAME_CREDITS, SRD_ATTRIBUTION],
};
