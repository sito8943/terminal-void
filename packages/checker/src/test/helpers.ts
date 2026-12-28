// A tiny valid game and its look. Each test breaks one thing in a copy.

import { dice, type GameData } from "@terminal-void/engine";
import type { GameLook } from "@terminal-void/look";

const check = { target: 10 };

const GAME: GameData = {
  classes: {
    knight: { id: "knight", checks: { sneak: "expert", spot: "proficient" }, hitDie: 10, initiative: 1, armor: [[1, 16], [3, 17]] },
    witch: { id: "witch", checks: { pray: "expert" }, hitDie: 6, initiative: 2, armor: [[1, 12]] },
  },
  damageTypes: { fire: {}, slashing: {} },
  enemyTypes: { vermin: { weak: ["fire"] } },
  starterWeapons: { knight: "club", witch: "wand" },
  spells: {
    spark: { id: "spark", classes: { witch: 1 }, target: "enemy", cost: 0, roll: "attack", power: dice(1, 8), damageType: "fire" },
    lullaby: { id: "lullaby", classes: { witch: 2 }, target: "enemy", cost: 1, roll: "wis", condition: "asleep" },
    ward: { id: "ward", classes: { witch: 1 }, target: "self", cost: 2, roll: "none", reaction: true, shield: { ac: 4 } },
  },
  skills: {
    grit: { id: "grit", classes: { knight: 1 }, target: "self", cost: "bonus", effects: [{ do: "heal", dice: dice(1, 6) }] },
    taunt: { id: "taunt", classes: { knight: 1 }, target: "enemy", cost: "bonus", effects: [{ do: "markEnemy" }] },
    flurry: { id: "flurry", classes: { knight: 2 }, target: "self", cost: "passive", effects: [{ do: "attacks", count: 2 }] },
    swarm: { id: "swarm", cost: "action", uses: 1, below: 0.5, effects: [{ do: "summon", enemies: ["rat"] }] },
    brace: { id: "brace", classes: { knight: 3 }, target: "self", cost: "reaction", effects: [{ do: "softenHit", takes: 0.5 }] },
  },
  items: {
    tonic: { id: "tonic", type: "potion", effect: { hp: dice(1, 6, 2) } },
    flask: { id: "flask", type: "throwable", damage: dice(2, 8), damageType: "fire" },
    club: { id: "club", type: "weapon", class: "knight", damage: dice(1, 6), damageType: "slashing" },
    wand: { id: "wand", type: "weapon", class: "witch", damage: dice(1, 4) },
    crown: { id: "crown", type: "weapon", damage: dice(2, 6) },
  },
  enemies: {
    rat: { type: "vermin", hp: 4, ac: 10, initiative: 0, attack: { bonus: 2, damage: dice(1, 4), count: 1 }, xpReward: 10, goldReward: 1 },
    queen: { hp: 30, ac: 12, initiative: 0, attack: { bonus: 3, damage: dice(1, 6), count: 1 }, boss: true, skills: ["swarm"], xpReward: 90, goldReward: 9, drops: [{ item: "crown", chance: 1 }] },
  },
  titles: { slayer: "queen" },
  shopItems: { tonic: 5, flask: 8 },
  sellValues: { club: 4 },
  areas: { cellar: { levels: [1, 3], groups: [{ enemies: ["rat"] }] } },
  scenarios: { damp: { area: "cellar" } },
  rooms: {
    gate: { scenario: "damp", exits: ["hall"] },
    hall: { scenario: "damp", exits: ["gate", "throne"], feature: "well" },
    throne: { scenario: "damp", exits: ["hall"], boss: "queen" },
  },
  features: {
    well: { check: "pray", orChecks: ["spot"], hurt: { sides: 2 }, rewards: [{ do: "loot", item: "tonic", itemFrom: 11, gold: dice(2, 6) }, { do: "xp", share: 0.5 }] },
  },
  checks: { sneak: check, spot: check, pray: check },
  startRoom: "gate",
  potionItem: "tonic",
  starterPotions: 1,
  rules: {
    conBonus: 2,
    abilityBonus: [[1, 2]],
    proficiency: [[1, 2]],
    maxLevel: 3,
    xpTable: [0, 100, 300],
    xpShare: 1,
    mpTable: [4, 6, 8],
    cantripLevels: [3],
    spellDcBase: 8,
    sellShare: 0.5,
    exploreTable: [["surprise", 1], ["battle", 12], ["nothing", 18], ["treasure", 20]],
    treasureDice: dice(2, 6),
    fumbleRoll: 1,
    critRoll: 20,
    fleeTarget: 10,
    checkExpertBonus: 5,
    checkBonus: 1,
    checkLevelsPerBonus: 2,
    defeatGoldLoss: 0.5,
    restAmbushBase: 2,
    restAmbushCap: 8,
    restPerfectRoll: 20,
    restManaSides: 6,
  },
};

const words = (ids: string[]) => Object.fromEntries(ids.map((id) => [id, id]));
const named = (ids: string[]) => Object.fromEntries(ids.map((id) => [id, { name: id, description: id }]));

const content = {
  enemies: words(["rat", "queen"]),
  classes: words(["knight", "witch"]),
  damageTypes: words(["fire", "slashing"]),
  enemyTypes: words(["vermin"]),
  titles: words(["slayer"]),
  areas: words(["cellar"]),
  scenarios: words(["damp"]),
  spells: Object.fromEntries(["spark", "lullaby", "ward"].map((id) => [id, { name: id, description: () => id }])),
  skills: { ...named(["grit", "taunt", "flurry", "brace"]), swarm: { name: "Swarm", description: "Calls rats.", used: () => "" } },
  items: { ...named(["tonic", "flask"]), club: { name: "Club" }, wand: { name: "Wand" }, crown: { name: "Crown" } },
  rooms: named(["gate", "hall", "throne"]),
  features: {
    well: {
      name: "Well", here: "A well.", option: "Pray", options: { spot: "Look in" }, detail: () => "", success: "Yes.", fail: () => "No.",
      loot: { gold: () => "", item: () => "" }, xp: { gained: () => "" },
    },
  },
};

const picture = { src: "p.svg" };

const LOOK = {
  id: "tiny",
  name: "Tiny",
  shortName: "Tiny",
  description: "A tiny game.",
  colors: { bg: "#000", fg: "#fff", dim: "#aaa", accent: "#ff0", good: "#0f0", bad: "#f88", warn: "#fc0", story: "#8cf", dice: "#c9f" },
  icons: { page: { src: "icon.svg", type: "image/svg+xml" }, app: [{ src: "icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }] },
  defaultLang: "en",
  texts: { en: { content, story: {}, words: {} } },
  pictures: { areas: { cellar: { ...picture, focus: "50% 50%" } }, enemies: { rat: { ...picture, height: 0.5 }, queen: { ...picture, height: 1 } } },
  damageElements: { fire: "fire" },
  credits: [],
} as unknown as GameLook;

/** Writes a value at a path like "rooms.gate.exits" of a copy; `undefined` removes it. */
function broken<T>(subject: T, changes: Record<string, unknown>): T {
  const copy = clone(subject) as Record<string, unknown>;
  for (const [path, value] of Object.entries(changes)) {
    const keys = path.split(".");
    const last = keys.pop() ?? "";
    const parent = keys.reduce((at, key) => at[key] as Record<string, unknown>, copy);
    if (value === undefined) delete parent[last];
    else parent[last] = value;
  }
  return copy as T;
}

/** structuredClone can't copy the lines, which are functions. */
const clone = (value: unknown): unknown =>
  Array.isArray(value)
    ? value.map(clone)
    : typeof value === "object" && value !== null
      ? Object.fromEntries(Object.entries(value).map(([k, v]) => [k, clone(v)]))
      : value;

export const game = (changes: Record<string, unknown> = {}): GameData => broken(GAME, changes);
export const look = (changes: Record<string, unknown> = {}): GameLook => broken(LOOK, changes);
