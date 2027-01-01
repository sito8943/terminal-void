import type { FlowId, Screen } from "./types";

export const FLOWS: readonly FlowId[] = ["start", "hero", "adventure", "battle", "system"];

/** What the file picker offers for a song. */
export const SONG_ACCEPT = ".mp3,.ogg,audio/mpeg,audio/ogg";

/** The labels an option's button has, when they aren't just its own id: Continue says Start Game while there is no hero. */
export const LABELS_OF_OPTION: Readonly<Record<string, readonly string[]>> = {
  continue: ["continueGame", "startGame"],
  camp: ["makeCamp"],
  accept: ["acceptQuest"],
  decline: ["declineQuest"],
};

/** Backgrounds that are a picture shared by several screens of the app, not a screen of its own (`SCREEN_GROUPS` in the look): they can't be black. */
export const SHARED_BACKGROUNDS: readonly string[] = ["newHero"];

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
      { to: "newHero", by: "newGame" },
      { to: "heroes", by: "heroes" },
      { to: "settings", by: "settings" },
      { to: "credits", by: "credits" },
    ],
  },
  { id: "heroes", flow: "start", backgrounds: ["heroes", "deleteHero", "confirmDelete"], at: [2, 0], texts: [], labels: ["newHero", "deleteHero", "confirmYes", "confirmNo", "back"], options: ["delete", "accept", "decline", "back"], goes: [{ to: "home", by: "back" }] },
  { id: "settings", flow: "start", backgrounds: ["settings", "diceDetails"], at: [2, 1], texts: ["words.ui.settings.kinds."], labels: ["back"], options: ["back"], goes: [{ to: "home", by: "back" }] },
  { id: "credits", flow: "start", backgrounds: ["credits"], at: [2, 2], texts: [], labels: ["back"], options: ["back"], goes: [{ to: "home", by: "back" }] },

  {
    id: "newHero",
    flow: "hero",
    backgrounds: ["newHero", "name", "race", "subrace", "gender", "class"],
    at: [3, 1],
    texts: ["words.ui.lines.nameStory", "words.ui.lines.raceStory", "words.ui.lines.subraceStory", "words.ui.lines.genderStory", "content.genders.", "content.byGender.", "words.ui.lines.classStory"],
    options: [],
    goes: [{ to: "explore" }],
    things: ["races", "classes"],
  },

  {
    id: "explore",
    flow: "adventure", backgrounds: ["menu", "walk", "map", "character", "skills", "spells", "inventory", "quests", "log", "help"],
    at: [4, 1],
    texts: ["story.game.", "story.explore.nothing.", "words.ui.lines.bossNear", "content.features."],
    labels: ["walk", "goForward", "goBack", "goLeft", "goRight", "goUp", "goDown", "spar", "makeCamp", "map", "character", "inventory", "quests", "acceptQuest", "declineQuest", "carryOn", "shop", "log", "help", "save", "mainMenu"],
    options: ["walk", "leave", "goForward", "goBack", "goLeft", "goRight", "goUp", "goDown", "search", "boss", "accept", "decline", "spar", "camp", "map", "character", "inventory", "shop", "quests", "log", "help", "save", "mainMenu"],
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
  { id: "shop", flow: "adventure", backgrounds: ["shop", "bought"], at: [4, 0], texts: [], labels: ["equipYes", "equipNo", "back"], options: ["accept", "decline", "back"], goes: [{ to: "explore", by: "back" }], things: ["items"] },
  { id: "camp", flow: "adventure", backgrounds: [], at: [4, 2], texts: ["story.camp."], labels: ["rest", "breakCamp", "character", "inventory", "quests", "log", "save"], options: ["rest", "character", "inventory", "quests", "log", "save", "back"], goes: [{ to: "explore", by: "back" }] },
  {
    id: "encounter",
    flow: "adventure", backgrounds: [],
    at: [5, 1],
    texts: ["story.explore.battle.", "story.explore.surprise."],
    labels: ["fight", "sneak"],
    options: ["sneak"],
    goes: [{ to: "battle" }, { to: "explore", by: "sneak" }],
    things: ["enemies"],
  },
  { id: "treasure", flow: "adventure", backgrounds: [], at: [5, 2], texts: ["story.explore.treasure."], options: [], goes: [{ to: "explore" }], things: ["items"] },

  {
    id: "battle",
    flow: "battle", backgrounds: [],
    at: [6, 1],
    texts: ["words.rolls.", "words.ui.lines.reactionsDetail"],
    labels: ["attack", "skills", "spells", "flee", "endTurn", "reactionsOn", "reactionsOff"],
    options: ["attack", "skills", "spells", "potion", "flee", "endTurn"],
    goes: [{ to: "explore", by: "flee" }, { to: "explore" }, { to: "fall" }, { to: "ending" }],
    things: ["enemies", "skills", "spells", "items"],
  },
  { id: "bossIntro", flow: "battle", backgrounds: [], at: [6, 3], texts: ["story.boss.intro.", "story.boss.appears"], options: [], goes: [{ to: "battle" }] },
  { id: "fall", flow: "battle", backgrounds: [], at: [7, 0], texts: [], options: [], goes: [{ to: "camp" }] },
  {
    id: "ending",
    flow: "battle", backgrounds: [],
    at: [7, 3],
    texts: ["story.boss.ending.", "story.boss.title", "story.boss.loot", "story.boss.after", "content.titles."],
    options: [],
    goes: [{ to: "explore" }],
  },

  { id: "update", flow: "system", dialog: true, backgrounds: [], at: [0, 3], texts: ["words.ui.update.", "words.feedback.updated"], options: [], goes: [{ to: "home" }] },
  { id: "goodbye", flow: "system", backgrounds: [], at: [1, 3], texts: ["words.ui.terminal."], options: [], goes: [] },
];
