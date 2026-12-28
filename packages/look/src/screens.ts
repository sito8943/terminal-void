/**
 * Ids of the screens of the app that may have a background picture (`pictures/screens/<id>.webp`).
 * Keep in sync with SCREENS in apps/web/src/shared/lib/screens.ts (a web test checks it).
 */
export const SCREEN_IDS = [
  "title", "name", "race", "subrace", "gender", "class", "heroes", "deleteHero", "confirmDelete", "menu", "character", "skills", "spells",
  "inventory", "shop", "map", "bought", "log", "credits", "help", "textSpeed", "autoSave", "settings", "diceDetails",
] as const;
