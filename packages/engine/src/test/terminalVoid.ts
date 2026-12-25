// Terminal Void's content for the tests, read from its files like the app does, with its ids as types.

import abilities from "@terminal-void/game/data/abilities.json";
import areas from "@terminal-void/game/data/areas.json";
import checks from "@terminal-void/game/data/checks.json";
import classes from "@terminal-void/game/data/classes.json";
import damageTypes from "@terminal-void/game/data/damageTypes.json";
import enemies from "@terminal-void/game/data/enemies.json";
import enemyTypes from "@terminal-void/game/data/enemyTypes.json";
import features from "@terminal-void/game/data/features.json";
import game from "@terminal-void/game/data/game.json";
import genders from "@terminal-void/game/data/genders.json";
import items from "@terminal-void/game/data/items.json";
import races from "@terminal-void/game/data/races.json";
import rooms from "@terminal-void/game/data/rooms.json";
import rules from "@terminal-void/game/data/rules.json";
import scenarios from "@terminal-void/game/data/scenarios.json";
import skills from "@terminal-void/game/data/skills.json";
import spells from "@terminal-void/game/data/spells.json";
import { gameFrom } from "@terminal-void/loader";
import type { GameData, RoomData } from "../game-data";
import type { ClassStats, Skill, Spell } from "../types";

/**
 * Its enemies without their other attacks (`attack.or`): picking one takes a roll, and the tests give each roll by hand, so they
 * would change with the game's content. battle.test.ts tests the picking on its own.
 */
const oneAttack = Object.fromEntries(Object.entries(enemies).map(([id, enemy]) => [id, { ...enemy, attack: { ...enemy.attack, or: undefined } }]));

export const TERMINAL_VOID: GameData = gameFrom({ game, abilities, areas, checks, classes, damageTypes, enemies: oneAttack, enemyTypes, features, genders, items, races, rooms, rules, scenarios, skills, spells });

export type AreaKey = keyof typeof areas;
export type ClassKey = keyof typeof classes;
export type EnemyKey = keyof typeof enemies;
export type RoomKey = keyof typeof rooms;
export type SkillKey = keyof typeof skills;
export type SpellKey = keyof typeof spells;

const keysOf = <K extends string>(table: Record<K, unknown>): K[] => Object.keys(table) as K[];

export const AREA_KEYS = keysOf(areas);
export const CLASS_KEYS = keysOf(classes);
export const ROOM_KEYS = keysOf(rooms);
export const SKILL_KEYS = keysOf(skills);
export const SPELL_KEYS = keysOf(spells);

export const CLASSES = TERMINAL_VOID.classes as Record<ClassKey, ClassStats>;
export const ROOMS = TERMINAL_VOID.rooms as Record<RoomKey, RoomData>;
export const SKILLS = TERMINAL_VOID.skills as Record<SkillKey, Skill>;
export const SPELLS = TERMINAL_VOID.spells as Record<SpellKey, Spell>;
export const { rules: RULES } = TERMINAL_VOID;
export const START_ROOM = TERMINAL_VOID.startRoom as RoomKey;
