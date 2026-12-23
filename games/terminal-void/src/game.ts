// The whole game, as the plain data the engine receives.

import type { GameData } from "@terminal-void/engine";
import {
  BOSS_SUMMONS, CHECKS, CLASSES, ENEMIES, ITEMS, LEGENDARY_WEAPONS, POTION_ITEM, SHOP_ITEMS, SHOP_WEAPONS, SKILLS, SPELLS,
  STARTER_POTIONS, STARTER_WEAPON_VALUES, STARTER_WEAPONS, TITLES, WEAPONS,
} from "./constants";
import { RULES } from "./rules";
import { AREAS, ROOMS, SCENARIOS, START_ROOM } from "./world";

export const TERMINAL_VOID: GameData = {
  weapons: WEAPONS,
  classes: CLASSES,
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
  checks: CHECKS,
  startRoom: START_ROOM,
  potionItem: POTION_ITEM,
  starterPotions: STARTER_POTIONS,
  bossSummons: BOSS_SUMMONS,
  rules: RULES,
};
