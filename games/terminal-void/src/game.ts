// The whole game, as the plain data the engine receives.

import type { GameData } from "@terminal-void/engine";
import {
  CHECKS, CLASSES, DEFAULT_RACE, ENEMIES, FEATURES, ITEMS, LEGENDARY_WEAPONS, POTION_ITEM, RACES, RENAMED_ENEMIES, SHOP_ITEMS, SHOP_WEAPONS, SKILLS, SPELLS,
  STARTER_POTIONS, STARTER_WEAPON_VALUES, STARTER_WEAPONS, TITLES, WEAPONS,
} from "./constants";
import { RULES } from "./rules";
import { AREAS, ROOMS, SCENARIOS, START_ROOM } from "./world";

export const TERMINAL_VOID: GameData = {
  weapons: WEAPONS,
  classes: CLASSES,
  races: RACES,
  defaultRace: DEFAULT_RACE,
  starterWeapons: STARTER_WEAPONS,
  legendaryWeapons: LEGENDARY_WEAPONS,
  spells: SPELLS,
  skills: SKILLS,
  items: ITEMS,
  enemies: ENEMIES,
  titles: TITLES,
  shopItems: SHOP_ITEMS,
  shopWeapons: SHOP_WEAPONS,
  starterWeaponValues: STARTER_WEAPON_VALUES,
  areas: AREAS,
  scenarios: SCENARIOS,
  rooms: ROOMS,
  features: FEATURES,
  checks: CHECKS,
  startRoom: START_ROOM,
  potionItem: POTION_ITEM,
  starterPotions: STARTER_POTIONS,
  rules: RULES,
  renamedEnemies: RENAMED_ENEMIES,
};

/** The name the app loads any game's data by. */
export const GAME = TERMINAL_VOID;
