// Terminal Void's content for the tests, read from its files like the app does, with its ids as types.

import areas from "../../../../games/terminal-void/data/areas.json";
import checks from "../../../../games/terminal-void/data/checks.json";
import classes from "../../../../games/terminal-void/data/classes.json";
import enemies from "../../../../games/terminal-void/data/enemies.json";
import features from "../../../../games/terminal-void/data/features.json";
import game from "../../../../games/terminal-void/data/game.json";
import genders from "../../../../games/terminal-void/data/genders.json";
import items from "../../../../games/terminal-void/data/items.json";
import races from "../../../../games/terminal-void/data/races.json";
import rooms from "../../../../games/terminal-void/data/rooms.json";
import rules from "../../../../games/terminal-void/data/rules.json";
import scenarios from "../../../../games/terminal-void/data/scenarios.json";
import skills from "../../../../games/terminal-void/data/skills.json";
import spells from "../../../../games/terminal-void/data/spells.json";
import weapons from "../../../../games/terminal-void/data/weapons.json";
import { gameFrom } from "../../../loader/src/game";
import type { GameData, RoomData } from "../game-data";
import type { ClassStats, Skill, Spell, Weapon } from "../types";

export const TERMINAL_VOID: GameData = gameFrom({ game, areas, checks, classes, enemies, features, genders, items, races, rooms, rules, scenarios, skills, spells, weapons });

export type AreaKey = keyof typeof areas;
export type ClassKey = keyof typeof classes;
export type EnemyKey = keyof typeof enemies;
export type RoomKey = keyof typeof rooms;
export type SkillKey = keyof typeof skills;
export type SpellKey = keyof typeof spells;
export type WeaponKey = keyof typeof weapons;

const keysOf = <K extends string>(table: Record<K, unknown>): K[] => Object.keys(table) as K[];

export const AREA_KEYS = keysOf(areas);
export const CLASS_KEYS = keysOf(classes);
export const ROOM_KEYS = keysOf(rooms);
export const SKILL_KEYS = keysOf(skills);
export const SPELL_KEYS = keysOf(spells);

export const CLASSES = TERMINAL_VOID.classes as Record<ClassKey, ClassStats>;
export const LEGENDARY_WEAPONS = TERMINAL_VOID.legendaryWeapons as Record<ClassKey, WeaponKey>;
export const ROOMS = TERMINAL_VOID.rooms as Record<RoomKey, RoomData>;
export const SKILLS = TERMINAL_VOID.skills as Record<SkillKey, Skill>;
export const SPELLS = TERMINAL_VOID.spells as Record<SpellKey, Spell>;
export const WEAPONS = TERMINAL_VOID.weapons as Record<WeaponKey, Weapon>;
export const { rules: RULES } = TERMINAL_VOID;
export const START_ROOM = TERMINAL_VOID.startRoom as RoomKey;
