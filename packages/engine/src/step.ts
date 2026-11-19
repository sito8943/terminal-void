// Single entry point: step(state, action, rng) → { state, messages }.
// Ports managers/{event,battle,action,game}_manager.py without any I/O.

import {
  addDefeated,
  applyItem,
  createCharacter,
  createEnemy,
  createItem,
  createWeapon,
  damageOf,
  gainXp,
  heal,
  takeDamage,
  validateName,
} from "./character";
import {
  CLASSES,
  ENEMY_KEYS,
  EVENT_CHANCES,
  EVENT_STORIES,
  FLEE_CHANCE,
  ITEMS,
  SHOP_ITEMS,
  SHOP_WEAPONS,
  TREASURE_GOLD,
  VICTORY_HEAL,
  WEAPONS,
  type ClassKey,
  type EventKind,
  type ItemKey,
  type WeaponKey,
} from "./data";
import { pick, randInt, type Rng } from "./rng";
import { maxHp } from "./stats";
import type { Character, Enemy, GameState, Message, Tone } from "./types";

export const LOG_LIMIT = 200;

export type Action =
  | { type: "newGame"; name: string; classKey: ClassKey }
  | { type: "explore" }
  | { type: "attack" }
  | { type: "usePotion" }
  | { type: "flee" }
  | { type: "useItem"; index: number }
  | { type: "buy"; kind: "item"; key: ItemKey }
  | { type: "buy"; kind: "weapon"; key: WeaponKey };

export interface StepResult {
  state: GameState;
  messages: Message[];
}

export function createGame(): GameState {
  return { character: null, phase: { kind: "explore" }, log: [] };
}

// --- Small helpers ---

const msg = (text: string, tone: Tone = "info"): Message => ({ text, tone });

const story = (lines: readonly string[], tone: Tone = "story"): Message[] =>
  lines.map((l) => msg(l, tone));

const fail = (state: GameState, text: string): StepResult => ({
  state,
  messages: [msg(text, "error")],
});

const appendLog = (log: string[], ...entries: string[]): string[] =>
  [...log, ...entries].slice(-LOG_LIMIT);

/** Roll 1–100 against EVENT_CHANCES (bigger chance → more often). */
export function rollEvent(rng: Rng): EventKind {
  let roll = randInt(rng, 1, 100);
  for (const [kind, chance] of EVENT_CHANCES) {
    if (roll <= chance) return kind;
    roll -= chance;
  }
  return "nothing";
}

export interface ShopOffer {
  kind: "item" | "weapon";
  key: ItemKey | WeaponKey;
  name: string;
  detail: string;
  price: number;
}

/** What the shop sells to this character: items + weapons better than the equipped one. */
export function shopOffers(c: Character): ShopOffer[] {
  const offers: ShopOffer[] = [];
  for (const [key, price] of Object.entries(SHOP_ITEMS) as [ItemKey, number][]) {
    const item = ITEMS[key];
    offers.push({ kind: "item", key, name: item.name, detail: item.description, price });
  }
  for (const [key, price] of Object.entries(SHOP_WEAPONS) as [WeaponKey, number][]) {
    const weapon = WEAPONS[key];
    if (weapon.damage > c.weapon.damage) {
      offers.push({ kind: "weapon", key, name: weapon.name, detail: `Damage ${weapon.damage}`, price });
    }
  }
  return offers;
}

// --- Step ---

export function step(state: GameState, action: Action, rng: Rng): StepResult {
  if (action.type === "newGame") return newGame(state, action.name, action.classKey);

  const c = state.character;
  if (!c) return fail(state, "No character yet. Start a new game first.");

  if (state.phase.kind === "battle") {
    const enemy = state.phase.enemy;
    switch (action.type) {
      case "attack":
        return attack(state, c, enemy);
      case "usePotion":
        return battlePotion(state, c, enemy);
      case "flee":
        return flee(state, c, enemy, rng);
      default:
        return fail(state, "You can't do that in the middle of a battle!");
    }
  }

  switch (action.type) {
    case "explore":
      return explore(state, c, rng);
    case "useItem":
      return useItem(state, c, action.index);
    case "buy":
      return buy(state, c, action.kind, action.key);
    default:
      return fail(state, "There is nothing to fight here.");
  }
}

function newGame(state: GameState, rawName: string, classKey: ClassKey): StepResult {
  const name = rawName.trim();
  const error = validateName(name);
  if (error) return fail(state, error);
  if (!(classKey in CLASSES)) return fail(state, `Unknown class: ${classKey}`);

  const character = createCharacter(name, classKey);
  return {
    state: { ...state, character, phase: { kind: "explore" } },
    messages: story(
      [
        `Welcome, ${name} the ${character.stats.name}...`,
        "The terminal void has been waiting for you.",
        `You carry a ${character.weapon.name} and ${character.inventory.length} potions. Use them wisely.`,
        "Your adventure begins now.",
      ],
      "good",
    ),
  };
}

// --- Explore ---

function explore(state: GameState, c: Character, rng: Rng): StepResult {
  const kind = rollEvent(rng);

  if (kind === "battle") {
    const enemy = createEnemy(pick(rng, ENEMY_KEYS), c.level);
    return {
      state: {
        ...state,
        phase: { kind: "battle", enemy },
        log: appendLog(state.log, `Battle started: ${c.name} vs ${enemy.name} (level ${enemy.level})`),
      },
      messages: story(
        [...EVENT_STORIES.battle, `A wild ${enemy.name} appears! Prepare for battle!`],
        "bad",
      ),
    };
  }

  if (kind === "treasure") {
    const gold = randInt(rng, TREASURE_GOLD[0], TREASURE_GOLD[1]);
    const character = { ...c, gold: c.gold + gold };
    return {
      state: { ...state, character },
      messages: story(
        [...EVENT_STORIES.treasure, `You found ${gold} gold! Total: ${character.gold}`],
        "warn",
      ),
    };
  }

  return { state, messages: story(EVENT_STORIES.nothing) };
}

// --- Battle ---

interface Turn {
  character: Character;
  enemy: Enemy;
  /** Lines shown to the player. */
  lines: string[];
  /** Lines written to the battle log (defaults to `lines`). */
  logLines?: string[];
}

function hit<A extends Character | Enemy, T extends Character | Enemy>(attacker: A, target: T) {
  const damage = damageOf(attacker);
  return { target: takeDamage(target, damage), line: `${attacker.name} hits ${target.name} for ${damage} damage.` };
}

/** Enemy hits back if still alive, then resolves victory / defeat. */
function finishTurn(state: GameState, turn: Turn, enemyAttacks: boolean): StepResult {
  let { character, enemy } = turn;
  const lines = [...turn.lines];
  const logLines = [...(turn.logLines ?? turn.lines)];

  if (enemyAttacks && enemy.hp > 0) {
    const r = hit(enemy, character);
    character = r.target;
    lines.push(r.line);
    logLines.push(r.line);
  }

  const messages = lines.map((l) => msg(l, "info"));
  const log = appendLog(state.log, ...logLines);

  if (enemy.hp <= 0) return victory(state, character, enemy, messages, log);
  if (character.hp <= 0) return defeat(state, character, enemy, messages, log);

  return {
    state: { ...state, character, phase: { kind: "battle", enemy }, log },
    messages,
  };
}

function attack(state: GameState, c: Character, enemy: Enemy): StepResult {
  const r = hit(c, enemy);
  return finishTurn(state, { character: c, enemy: r.target, lines: [r.line] }, true);
}

function battlePotion(state: GameState, c: Character, enemy: Enemy): StepResult {
  const index = c.inventory.findIndex((i) => i.type === "potion");
  const potion = c.inventory[index];
  if (!potion) return { state, messages: [msg("You have no potions!", "warn")] };

  const healed = applyItem(c, potion);
  const character = { ...healed, inventory: c.inventory.filter((_, i) => i !== index) };
  const line = `${c.name} used ${potion.name} and recovered ${character.hp - c.hp} HP.`;
  return finishTurn(state, { character, enemy, lines: [line] }, true);
}

function flee(state: GameState, c: Character, enemy: Enemy, rng: Rng): StepResult {
  if (rng() >= FLEE_CHANCE) {
    return finishTurn(
      state,
      {
        character: c,
        enemy,
        lines: ["You failed to escape!"],
        logLines: [`${c.name} failed to flee from ${enemy.name}`],
      },
      true,
    );
  }
  return {
    state: {
      ...state,
      phase: { kind: "explore" },
      log: appendLog(state.log, `${c.name} fled from ${enemy.name}`),
    },
    messages: story(["You run as fast as you can...", "You escaped!"], "warn"),
  };
}

function victory(
  state: GameState,
  c: Character,
  enemy: Enemy,
  messages: Message[],
  log: string[],
): StepResult {
  const oldLevel = c.level;
  let character = gainXp(c, enemy.xpReward);
  character = addDefeated({ ...character, gold: character.gold + enemy.goldReward }, enemy.name);
  const beforeHeal = character.hp;
  character = heal(character, Math.trunc(maxHp(character.stats, character.level) * VICTORY_HEAL));

  const lines = [
    `${enemy.name} has been defeated!`,
    `You gain ${enemy.xpReward} XP and ${enemy.goldReward} gold.`,
    `You catch your breath and recover ${character.hp - beforeHeal} HP.`,
  ];
  if (character.level > oldLevel) lines.push(`Level up! You are now level ${character.level}!`);

  return {
    state: {
      ...state,
      character,
      phase: { kind: "explore" },
      log: appendLog(log, `${c.name} defeated ${enemy.name} (+${enemy.xpReward} XP, +${enemy.goldReward} gold)`),
    },
    messages: [...messages, ...story(lines, "good")],
  };
}

function defeat(
  state: GameState,
  c: Character,
  enemy: Enemy,
  messages: Message[],
  log: string[],
): StepResult {
  const character = { ...c, hp: maxHp(c.stats, c.level) };
  return {
    state: {
      ...state,
      character,
      phase: { kind: "explore" },
      log: appendLog(log, `${c.name} was defeated by ${enemy.name}`),
    },
    messages: [
      ...messages,
      ...story([`${enemy.name} was too strong...`, "You wake up at the edge of the void, fully healed."], "bad"),
    ],
  };
}

// --- Inventory & shop ---

function useItem(state: GameState, c: Character, index: number): StepResult {
  const item = c.inventory[index];
  if (!item) return fail(state, "There is no such item in your bag.");
  if (c.hp >= maxHp(c.stats, c.level)) return { state, messages: [msg("Your HP is already full.", "warn")] };

  const healed = applyItem(c, item);
  const character = { ...healed, inventory: c.inventory.filter((_, i) => i !== index) };
  return {
    state: { ...state, character },
    messages: [msg(`You used ${item.name} and recovered ${character.hp - c.hp} HP.`, "good")],
  };
}

function buy(state: GameState, c: Character, kind: "item" | "weapon", key: string): StepResult {
  const offer = shopOffers(c).find((o) => o.kind === kind && o.key === key);
  if (!offer) return fail(state, "The shop doesn't sell that to you.");
  if (c.gold < offer.price) return fail(state, `Not enough gold. You need ${offer.price} gold.`);

  const paid = { ...c, gold: c.gold - offer.price };
  const character =
    offer.kind === "item"
      ? { ...paid, inventory: [...paid.inventory, createItem(offer.key as ItemKey)] }
      : { ...paid, weapon: createWeapon(offer.key as WeaponKey) };

  return {
    state: { ...state, character },
    messages: [msg(`You bought ${offer.name} for ${offer.price} gold.`, "good")],
  };
}
