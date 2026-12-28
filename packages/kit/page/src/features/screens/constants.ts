import type { FlowId, Screen } from "./types";

export const FLOWS: readonly FlowId[] = ["start", "hero", "adventure", "battle", "system"];

/** The screens of the game, in the order the maker meets them. The engine decides where each one goes: the maker can't change it. */
export const SCREENS: readonly Screen[] = [
  { id: "speed", flow: "start", backgrounds: ["textSpeed", "autoSave"], at: [0, 1], texts: ["words.ui.settings.firstSpeed."], options: [], goes: [{ to: "home" }] },
  {
    id: "home",
    flow: "start", backgrounds: ["title"],
    at: [1, 1],
    texts: ["words.ui.titles."],
    labels: ["continueGame", "startGame", "newGame", "heroes", "settings", "credits", "help"],
    options: ["continue", "newGame", "heroes", "settings", "credits", "help"],
    goes: [
      { to: "explore", by: "continue" },
      { to: "name", by: "newGame" },
      { to: "heroes", by: "heroes" },
      { to: "settings", by: "settings" },
      { to: "credits", by: "credits" },
    ],
  },
  { id: "heroes", flow: "start", backgrounds: ["heroes", "deleteHero", "confirmDelete"], at: [2, 0], texts: [], labels: ["newHero", "deleteHero", "confirmYes", "confirmNo", "back"], options: ["delete", "back"], goes: [{ to: "home", by: "back" }] },
  { id: "settings", flow: "start", backgrounds: ["settings", "diceDetails"], at: [2, 1], texts: ["words.ui.settings.kinds."], labels: ["back"], options: ["back"], goes: [{ to: "home", by: "back" }] },
  { id: "credits", flow: "start", backgrounds: ["credits"], at: [2, 2], texts: [], labels: ["back"], options: ["back"], goes: [{ to: "home", by: "back" }] },

  { id: "name", flow: "hero", backgrounds: ["name"], at: [3, 0], texts: ["words.ui.lines.nameStory"], options: [], goes: [{ to: "race" }] },
  { id: "race", flow: "hero", backgrounds: ["race"], at: [4, 0], texts: ["words.ui.lines.raceStory"], options: [], goes: [{ to: "subrace" }, { to: "gender" }], things: ["races"] },
  { id: "subrace", flow: "hero", backgrounds: ["subrace"], at: [4, 1], texts: ["words.ui.lines.subraceStory"], options: [], goes: [{ to: "gender" }] },
  { id: "gender", flow: "hero", backgrounds: ["gender"], at: [5, 0], texts: ["words.ui.lines.genderStory", "content.genders.", "content.byGender."], options: [], goes: [{ to: "class" }] },
  { id: "class", flow: "hero", backgrounds: ["class"], at: [6, 0], texts: ["words.ui.lines.classStory"], options: [], goes: [{ to: "explore" }], things: ["classes"] },

  {
    id: "explore",
    flow: "adventure", backgrounds: ["menu", "map", "character", "skills", "spells", "inventory", "log", "help"],
    at: [7, 1],
    texts: ["story.game.", "story.explore.nothing.", "words.ui.lines.bossNear", "content.features."],
    labels: ["spar", "makeCamp", "map", "character", "inventory", "shop", "log", "help", "save", "mainMenu"],
    options: ["walk", "leave", "search", "boss", "camp", "map", "character", "inventory", "shop", "log", "help", "save", "mainMenu"],
    goes: [
      { to: "encounter" },
      { to: "treasure" },
      { to: "bossIntro", by: "boss" },
      { to: "camp", by: "camp" },
      { to: "shop", by: "shop" },
      { to: "home", by: "mainMenu" },
    ],
    things: ["map", "areas", "scenarios"],
  },
  { id: "shop", flow: "adventure", backgrounds: ["shop", "bought"], at: [7, 0], texts: [], labels: ["equipYes", "equipNo", "back"], options: ["back"], goes: [{ to: "explore", by: "back" }], things: ["items"] },
  { id: "camp", flow: "adventure", backgrounds: [], at: [7, 2], texts: ["story.camp."], labels: ["rest", "breakCamp", "character", "inventory", "log", "save"], options: ["rest", "character", "inventory", "log", "save", "back"], goes: [{ to: "explore", by: "back" }] },
  {
    id: "encounter",
    flow: "adventure", backgrounds: [],
    at: [8, 1],
    texts: ["story.explore.battle.", "story.explore.surprise."],
    labels: ["fight", "sneak"],
    options: ["sneak"],
    goes: [{ to: "battle" }, { to: "explore", by: "sneak" }],
    things: ["enemies"],
  },
  { id: "treasure", flow: "adventure", backgrounds: [], at: [8, 2], texts: ["story.explore.treasure."], options: [], goes: [{ to: "explore" }], things: ["items"] },

  {
    id: "battle",
    flow: "battle", backgrounds: [],
    at: [9, 1],
    texts: ["words.rolls.", "words.ui.lines.reactionsDetail"],
    labels: ["attack", "skills", "spells", "flee", "endTurn", "reactionsOn", "reactionsOff"],
    options: ["attack", "skills", "spells", "potion", "flee", "endTurn"],
    goes: [{ to: "explore", by: "flee" }, { to: "explore" }, { to: "fall" }, { to: "ending" }],
    things: ["enemies", "skills", "spells", "items"],
  },
  { id: "bossIntro", flow: "battle", backgrounds: [], at: [9, 3], texts: ["story.boss.intro.", "story.boss.appears"], options: [], goes: [{ to: "battle" }] },
  { id: "fall", flow: "battle", backgrounds: [], at: [10, 0], texts: [], options: [], goes: [{ to: "camp" }] },
  {
    id: "ending",
    flow: "battle", backgrounds: [],
    at: [10, 3],
    texts: ["story.boss.ending.", "story.boss.title", "story.boss.loot", "story.boss.after", "content.titles."],
    options: [],
    goes: [{ to: "explore" }],
  },

  { id: "update", flow: "system", backgrounds: [], at: [0, 3], texts: ["words.ui.update.", "words.feedback.updated"], options: [], goes: [{ to: "home" }] },
  { id: "goodbye", flow: "system", backgrounds: [], at: [1, 3], texts: ["words.ui.terminal."], options: [], goes: [] },
];
