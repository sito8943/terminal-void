// A whole new game, as the files to write. Empty, it has its look, its rules and the texts of its screens, and nothing in it yet (the
// checker says what is missing). With the prefab things, the least that plays and that `check-game` finds nothing wrong with.
// The studio writes it into an empty folder; everything else is added from there.
import type { GameFolder } from "./types";
import { DATA_FOLDER, LOOK_FILE, PICTURES_FOLDER, PUBLIC_FOLDER, TEXTS_FOLDER } from "./files";

export interface NewGame {
  /** Lowercase letters, digits and dashes: the address of its saves. */
  id: string;
  /** As players read it. */
  name: string;
  /** With a few things that make it play at once (a class, a weapon, a potion, a rat, two rooms); without, it is empty. */
  prefab?: boolean;
}

/** What is wrong with them, or nothing. */
export function newGameProblems({ id, name }: NewGame): { id?: string; name?: string } {
  return {
    ...(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id) ? {} : { id: "Use lowercase letters, digits and dashes, like my-game." }),
    ...(name.trim() === "" ? { name: "Give it a name." } : {}),
  };
}

/** `my-game` of `My Game!`, for the id a name suggests. */
export const idOf = (name: string): string =>
  name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const json = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

const RULES = {
  statFor: { armor: "dex", hp: "con", initiative: "dex" },
  statIncreases: [4],
  proficiency: [
    [1, 2],
    [5, 3],
  ],
  maxLevel: 5,
  xpTable: [0, 100, 250, 500, 850],
  xpShare: 1,
  mpTable: [6, 9, 14, 18, 24],
  cantripLevels: [4],
  spellDcBase: 9,
  sellShare: 0.5,
  exploreTable: [
    ["surprise", 2],
    ["battle", 12],
    ["nothing", 16],
    ["treasure", 20],
  ],
  treasureDice: "2d6+3",
  fumbleRoll: 1,
  critRoll: 20,
  fleeTarget: 9,
  defeatGoldLoss: 0.25,
  restAmbushBase: 2,
  restAmbushCap: 8,
  restPerfectRoll: 20,
  restManaSides: 6,
  damage: { weak: 2, resists: 0.5 },
};

/** D&D's six, with their names and short names. */
const STATS = {
  str: ["Strength", "STR"],
  dex: ["Dexterity", "DEX"],
  con: ["Constitution", "CON"],
  int: ["Intelligence", "INT"],
  wis: ["Wisdom", "WIS"],
  cha: ["Charisma", "CHA"],
};
const STAT_ROWS = Object.fromEntries(Object.keys(STATS).map((stat) => [stat, {}]));
const STAT_TEXTS = Object.fromEntries(Object.entries(STATS).map(([stat, [full, short]]) => [stat, { name: full, short }]));

const ICON = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 16 16" shape-rendering="crispEdges">
<rect width="16" height="16" fill="#101418"/>
<rect x="3" y="4" width="2" height="2" fill="#7fd1a7"/>
<rect x="5" y="6" width="2" height="2" fill="#7fd1a7"/>
<rect x="3" y="8" width="2" height="2" fill="#7fd1a7"/>
<rect x="8" y="10" width="5" height="2" fill="#7fd1a7"/>
</svg>
`;

// Placeholders, to be replaced in the studio: a field at dusk, and a rat.
const AREA = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 64 36" shape-rendering="crispEdges">
<rect width="64" height="36" fill="#1d2a3a"/>
<rect y="20" width="64" height="16" fill="#25402f"/>
<rect x="44" y="5" width="6" height="6" fill="#e8c977"/>
<rect x="28" y="20" width="8" height="16" fill="#5b4a36"/>
<rect x="8" y="14" width="4" height="6" fill="#16241b"/>
<rect x="6" y="10" width="8" height="5" fill="#2f5a3c"/>
</svg>
`;

const RAT = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320" viewBox="0 0 16 16" shape-rendering="crispEdges">
<rect x="3" y="7" width="8" height="4" fill="#8b7f74"/>
<rect x="10" y="6" width="3" height="4" fill="#8b7f74"/>
<rect x="12" y="5" width="1" height="1" fill="#d9a3a3"/>
<rect x="12" y="7" width="1" height="1" fill="#101418"/>
<rect x="13" y="8" width="1" height="1" fill="#d9a3a3"/>
<rect x="4" y="11" width="1" height="1" fill="#6c625a"/>
<rect x="9" y="11" width="1" height="1" fill="#6c625a"/>
<rect x="0" y="9" width="3" height="1" fill="#d9a3a3"/>
</svg>
`;

/** The tables of an empty game: nothing in them yet. */
const EMPTY_TABLES = ["stats", "classes", "spells", "skills", "items", "damageTypes", "enemyTypes", "enemies", "areas", "scenarios", "rooms", "features", "checks"];

/** Path → text of every file of a new game called `name`. */
export function newGameFiles({ id, name, prefab = false }: NewGame): Record<string, string> {
  const title = name.trim();
  const look = {
    id,
    name: title,
    shortName: title,
    description: `${title}: a text RPG.`,
    colors: { bg: "#101418", fg: "#e2e8ee", dim: "#93a1ae", accent: "#7fd1a7", good: "#8fd9a8", bad: "#ff8078", warn: "#ffd479", story: "#9fc9ea", dice: "#c6b4ec" },
    icons: {
      page: { src: "icons/icon.svg", type: "image/svg+xml" },
      app: [
        { src: "icons/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
        { src: "icons/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "maskable" },
      ],
    },
    defaultLang: "en",
    credits: [`${title}: made with Terminal Void.`],
  };
  const data = {
    game: { startRoom: "camp", potionItem: "potion", starterPotions: 2, starterWeapons: { adventurer: "short_sword" }, titles: {}, shopItems: { potion: 15 }, sellValues: { short_sword: 5 } },
    rules: RULES,
    stats: STAT_ROWS,
    classes: { adventurer: { hitDie: 10, armor: [[1, 12]], armorStatMax: 2, checks: { sneak: "expert", spot: "expert" }, saves: ["con"], mainStat: "str", stats: { str: 14, dex: 14, con: 14, int: 10, wis: 12, cha: 10 } } },
    spells: {},
    skills: {},
    items: { potion: { type: "potion", effect: { hp: "2d4+2" } }, short_sword: { type: "weapon", class: "adventurer", damage: "1d6", damageType: "piercing" } },
    damageTypes: { piercing: {}, slashing: {}, bludgeoning: {} },
    enemies: {
      rat: { hp: 4, ac: 10, attack: { bonus: 2, damage: "1d4", count: 1, damageType: "piercing" }, stats: { str: 2, dex: 14, con: 9, int: 2, wis: 10, cha: 4 }, xpReward: 25, goldReward: 2 },
    },
    areas: { outskirts: { levels: [1, 5], groups: [{ enemies: ["rat"] }, { enemies: ["rat", "rat"], minLevel: 2 }] } },
    scenarios: { road: { area: "outskirts" } },
    rooms: { camp: { scenario: "road", exits: ["crossroads"] }, crossroads: { scenario: "road", exits: ["camp"] } },
    features: {},
    checks: { sneak: { target: 12, stat: "dex", opposedBy: "spot" }, spot: { target: 12, stat: "wis", opposedBy: "sneak" } },
  };
  if (!prefab) {
    Object.assign(data, Object.fromEntries(EMPTY_TABLES.map((table) => [table, {}])), {
      game: { titles: {}, shopItems: {}, sellValues: {}, starterWeapons: {}, starterPotions: 0 },
      // Without stats every hero gets the same bonus, until the game has some.
      rules: { ...RULES, abilityBonus: [[1, 0]] },
    });
  }
  const texts = {
    content: {
      enemies: { rat: "Rat" },
      spells: {},
      skills: {},
      items: { potion: { name: "Potion", description: "Restores {hp} HP." }, short_sword: { name: "Short Sword" } },
      titles: {},
      classes: { adventurer: "Adventurer" },
      stats: STAT_TEXTS,
      areas: { outskirts: "Outskirts" },
      scenarios: { road: "Road" },
      features: {},
      damageTypes: { piercing: "Piercing", slashing: "Slashing", bludgeoning: "Bludgeoning" },
      rooms: {
        camp: { name: "Camp", description: "A fire, a bedroll, and a road going somewhere." },
        crossroads: { name: "Crossroads", description: "Three roads meet. Something moves in the grass." },
      },
    },
    story: {
      "game.waiting": "The road is waiting.",
      "explore.surprise.1": "Something jumps at you!",
      "explore.battle.1": "Something moves ahead...",
      "explore.battle.2": "It hasn't seen you yet.",
      "explore.treasure.1": "Something shines on the ground...",
      "explore.treasure.2": "A lost purse!",
      "explore.nothing.1": "You walk on...",
      "explore.nothing.2": "The wind blows.",
      "explore.nothing.3": "Nothing happens.",
      "boss.intro.1": "The air goes still.",
      "boss.intro.2": "Something big is waiting for you.",
      "boss.appears": "The {enemy} comes for you!",
      "boss.loot": "It leaves the {weapon}! It's in your bag; equip it from the inventory.",
      "boss.ending.1": "It falls, and it doesn't get up.",
      "boss.ending.2": "The road is quiet again.",
      "boss.ending.3": "People will tell the story of {hero}.",
      "boss.title": "You have a name now.",
      "boss.after": "You can keep exploring.",
      "camp.made": "You make camp and rest.",
    },
    words: {
      ui: {
        titles: { title: `Welcome to ${title}` },
        settings: {
          firstSpeed: { title: "How fast should the story be told?", sample: "The road goes on, and something waits at its end. ({speed})" },
          kinds: { check: "Sneaking, searching" },
        },
        update: {
          story: ["While you were away, the world changed.", "The new version is already on your device."],
          steps: ["Saving {hero}... done", "Packing the bags... done", "Starting again..."],
        },
        terminal: { goodbye: "Your game is kept. See you on the road." },
        lines: {
          nameStory: ["One last thing before you set out...", "What is your name?"],
          classStory: ["Every hero walks a different path...", "Choose yours"],
          bossNear: "Something powerful waits behind the next door: get ready before you go in.",
          reactionsDetail: "It goes up by itself when it stops a hit",
        },
      },
      feedback: { updated: "Everything is up to date." },
      rolls: { advantage: "advantage ({dice}, keep the higher)", disadvantage: "disadvantage ({dice}, keep the lower)" },
    },
  };
  if (!prefab) texts.content = Object.fromEntries(Object.keys(texts.content).map((table) => [table, {}])) as typeof texts.content;
  return {
    [LOOK_FILE]: json(look),
    ...Object.fromEntries(Object.entries(data).map(([table, value]) => [`${DATA_FOLDER}/${table}.json`, json(value)])),
    [`${TEXTS_FOLDER}/en.json`]: json(texts),
    [`${PUBLIC_FOLDER}/icons/icon.svg`]: ICON,
    ...(prefab ? { [`${PICTURES_FOLDER}/areas/outskirts.svg`]: AREA, [`${PICTURES_FOLDER}/enemies/rat.svg`]: RAT } : {}),
  };
}

/** Writes a new game into `folder`, after making sure its id and name are right. */
export async function writeNewGame(folder: GameFolder, game: NewGame): Promise<void> {
  const problems = Object.values(newGameProblems(game));
  if (problems.length > 0) throw new Error(problems.join(" "));
  for (const [file, text] of Object.entries(newGameFiles(game))) await folder.write(file, text);
}
