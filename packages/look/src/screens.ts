/**
 * Ids of the screens of the app that may have a background picture (`pictures/screens/<id>.webp`).
 * Keep in sync with SCREENS in apps/web/src/shared/lib/screens.ts (a web test checks it).
 */
export const SCREEN_IDS = [
  "title", "name", "race", "subrace", "gender", "class", "heroes", "deleteHero", "confirmDelete", "menu", "walk", "character", "skills", "spells",
  "inventory", "quests", "shop", "map", "bought", "log", "credits", "help", "textSpeed", "autoSave", "settings", "diceDetails",
] as const;

/**
 * A picture shared by several screens of the app (`pictures/screens/<group>.webp`): the background of each of its screens that has none of its own.
 * Not in `SCREEN_IDS`: it is no screen, so it can't be a black screen.
 */
export const SCREEN_GROUPS = { newHero: ["name", "race", "subrace", "gender", "class"] } as const;
