// Screen descriptions. Pure functions of the game state + UI screen; no React here.
// Every option maps to an Effect so typed commands and tapped buttons do the same thing.

import {
  CLASS_KEYS,
  CLASSES,
  STARTER_WEAPONS,
  WEAPONS,
  attackPower,
  defensePower,
  maxHp,
  shopOffers,
  xpToNextLevel,
  type Action,
  type ClassKey,
  type GameState,
  type Tone,
} from "@terminal-void/engine";

export type Screen =
  | "title"
  | "name"
  | "class"
  | "confirmNew"
  | "menu"
  | "character"
  | "inventory"
  | "shop"
  | "log";

export type Effect =
  | { kind: "go"; screen: Screen }
  | { kind: "action"; action: Action }
  | { kind: "create"; classKey: ClassKey }
  | { kind: "continue" }
  | { kind: "newGame" }
  | { kind: "save" };

export interface Option {
  label: string;
  effect: Effect;
}

export interface View {
  title: string;
  tone: Tone;
  lines: string[];
  options: Option[];
  /** When set, free text is the answer (e.g. the character name). */
  prompt?: string;
}

const back: Option = { label: "Back", effect: { kind: "go", screen: "menu" } };

export function buildView(game: GameState, screen: Screen): View {
  const c = game.character;

  if (game.phase.kind === "battle" && c) {
    const e = game.phase.enemy;
    return {
      title: "Battle",
      tone: "bad",
      lines: [
        `${c.name}  HP ${c.hp}/${maxHp(c.stats, c.level)}`,
        `${e.name}  HP ${e.hp}/${maxHp(e.stats, e.level)}`,
      ],
      options: [
        { label: "Attack", effect: { kind: "action", action: { type: "attack" } } },
        { label: "Use potion", effect: { kind: "action", action: { type: "usePotion" } } },
        { label: "Flee", effect: { kind: "action", action: { type: "flee" } } },
      ],
    };
  }

  switch (screen) {
    case "title":
      return {
        title: "Welcome to the Terminal Void",
        tone: "info",
        lines: [],
        options: [
          { label: c ? "Continue Game" : "Start Game", effect: { kind: "continue" } },
          { label: "New Game", effect: { kind: "newGame" } },
        ],
      };

    case "confirmNew":
      return {
        title: "New Game",
        tone: "bad",
        lines: c ? [`${c.name} (level ${c.level}) will be lost.`, "Are you sure?"] : [],
        options: [
          { label: "Yes, start over", effect: { kind: "go", screen: "name" } },
          { label: "No, go back", effect: { kind: "go", screen: "title" } },
        ],
      };

    case "name":
      return {
        title: "Create Your Character",
        tone: "good",
        lines: ["A new soul enters the terminal void...", "What is your name?"],
        options: [],
        prompt: "name",
      };

    case "class":
      return {
        title: "Choose Your Class",
        tone: "good",
        lines: ["Every hero walks a different path...", "Choose wisely: your class shapes how you grow."],
        options: CLASS_KEYS.map((key) => {
          const s = CLASSES[key];
          const weapon = WEAPONS[STARTER_WEAPONS[key]].name;
          return {
            label: `${s.name.padEnd(8)} HP ${String(s.hp).padEnd(4)} ATK ${String(s.atk).padEnd(3)} DEF ${String(s.defense).padEnd(2)} ${weapon}`,
            effect: { kind: "create", classKey: key },
          };
        }),
      };

    case "character":
      if (!c) break;
      return {
        title: "Character",
        tone: "info",
        lines: [
          `Character: ${c.name} (level ${c.level})`,
          `Class: ${c.stats.name}`,
          `HP: ${c.hp}/${maxHp(c.stats, c.level)}`,
          `ATK: ${attackPower(c.stats, c.level)}`,
          `DEF: ${defensePower(c.stats, c.level)}`,
          `XP: ${c.xp}/${xpToNextLevel(c.level)}`,
          `Gold: ${c.gold}`,
          `Defeated: ${c.defeatedEnemies.join(", ") || "None"}`,
          `Weapon: ${c.weapon.name}, Damage: ${c.weapon.damage}`,
        ],
        options: [back],
      };

    case "inventory":
      if (!c) break;
      return {
        title: "Inventory",
        tone: "info",
        lines: [
          `HP ${c.hp}/${maxHp(c.stats, c.level)}   Gold ${c.gold}`,
          ...(c.inventory.length ? [] : ["Your bag is empty."]),
        ],
        options: [
          ...c.inventory.map((item, index) => ({
            label: `${item.name}  (${item.description})`,
            effect: { kind: "action", action: { type: "useItem", index } } as Effect,
          })),
          back,
        ],
      };

    case "shop":
      if (!c) break;
      return {
        title: "Shop",
        tone: "warn",
        lines: [`Gold ${c.gold}   Weapon: ${c.weapon.name} (${c.weapon.damage})`],
        options: [
          ...shopOffers(c).map((o) => ({
            label: `${o.name.padEnd(11)} ${o.detail.padEnd(16)} ${o.price} g`,
            effect: {
              kind: "action",
              action: o.kind === "item"
                ? { type: "buy", kind: "item", key: o.key }
                : { type: "buy", kind: "weapon", key: o.key },
            } as Effect,
          })),
          back,
        ],
      };

    case "log":
      return {
        title: "Battle Log",
        tone: "info",
        lines: game.log.length ? game.log.slice(-20) : ["The log is empty."],
        options: [back],
      };

    case "menu":
      break;
  }

  return {
    title: "Game Menu",
    tone: "info",
    lines: [],
    options: [
      { label: "Explore", effect: { kind: "action", action: { type: "explore" } } },
      { label: "Character", effect: { kind: "go", screen: "character" } },
      { label: "Inventory", effect: { kind: "go", screen: "inventory" } },
      { label: "Shop", effect: { kind: "go", screen: "shop" } },
      { label: "Log", effect: { kind: "go", screen: "log" } },
      { label: "Save", effect: { kind: "save" } },
      { label: "Main Menu", effect: { kind: "go", screen: "title" } },
    ],
  };
}

/** Typed command → option: a number ("1") or the start of a label ("att" → Attack). */
export function matchOption(options: Option[], input: string): Option | undefined {
  const text = input.trim().toLowerCase();
  if (!text) return undefined;
  const n = Number(text);
  if (Number.isInteger(n)) return options[n - 1];
  return options.find((o) => o.label.toLowerCase().startsWith(text));
}
