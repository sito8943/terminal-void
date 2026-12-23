import type { Element } from "@terminal-void/look";
import type { SpellKey } from "../constants";

export const SPELL_ELEMENTS: Record<SpellKey, Element> = {
  firebolt: "fire",
  burning_hands: "fire",
  scorching_ray: "fire",
  fireball: "fire",
  cone_of_cold: "cold",
  magic_missile: "force",
  shield: "force",
  sleep: "force",
  vampiric_touch: "dark",
  blight: "dark",
};
