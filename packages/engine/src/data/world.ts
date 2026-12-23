// World map: areas → scenarios → rooms. Rooms link through exits, always both ways
// (checked by tests). Names and descriptions live in the web's lang files.

import type { AreaData, RoomData, ScenarioData } from "./types";

export const AREA_KEYS = ["boot_sector", "deep_net", "kernel_abyss"] as const;
export type AreaKey = (typeof AREA_KEYS)[number];

export const SCENARIO_KEYS = ["cold_start", "memory_banks", "dead_links", "null_cathedral", "ring_zero", "panic_pits"] as const;
export type ScenarioKey = (typeof SCENARIO_KEYS)[number];

export const ROOM_KEYS = [
  "edge_of_void", "prompt_plaza", "bios_hall",
  "stack_ruins", "heap_wastes", "cache_shrine",
  "broken_bridge", "link_rot_marsh", "echo_server",
  "null_nave", "daemon_crypt", "root_altar",
  "syscall_gate", "interrupt_hall", "scheduler_wheel",
  "zombie_pens", "core_dump", "panic_throne",
] as const;
export type RoomKey = (typeof ROOM_KEYS)[number];

export const AREAS: Record<AreaKey, AreaData> = {
  boot_sector: {
    levels: [1, 3],
    groups: [
      { enemies: ["slime"], weight: 3 },
      { enemies: ["kobold"], weight: 2 },
      { enemies: ["goblin_minion"], weight: 2 },
      { enemies: ["goblin"], weight: 2 },
      { enemies: ["slime", "slime"], minLevel: 2, weight: 2 },
      { enemies: ["kobold", "kobold"], minLevel: 2 },
      { enemies: ["goblin", "goblin_minion"], minLevel: 2 },
      { enemies: ["goblin", "goblin"], minLevel: 3 },
      { enemies: ["goblin_minion", "goblin_minion", "goblin_minion"], minLevel: 3 },
    ],
  },
  deep_net: {
    levels: [3, 6],
    groups: [
      { enemies: ["wolf"], maxLevel: 4 },
      { enemies: ["orc"], weight: 2, maxLevel: 5 },
      { enemies: ["wolf", "wolf"], weight: 2 },
      { enemies: ["skeleton", "skeleton"] },
      { enemies: ["orc", "goblin_minion"] },
      { enemies: ["goblin", "goblin_minion", "goblin_minion"] },
      { enemies: ["wolf", "wolf", "wolf"], minLevel: 4 },
      { enemies: ["orc", "orc"], minLevel: 4 },
      { enemies: ["goblin", "goblin", "goblin"], minLevel: 4 },
      { enemies: ["orc", "orc", "goblin"], minLevel: 5 },
      { enemies: ["skeleton", "skeleton", "skeleton", "skeleton"], minLevel: 5 },
      { enemies: ["orc", "orc", "orc"], minLevel: 6 },
    ],
  },
  kernel_abyss: {
    levels: [6, 10],
    groups: [
      { enemies: ["ogre"], weight: 2, maxLevel: 7 },
      { enemies: ["ghoul", "ghoul"], weight: 2, maxLevel: 7 },
      { enemies: ["skeleton", "skeleton", "skeleton"], maxLevel: 7 },
      { enemies: ["ghoul", "ghoul", "ghoul"], weight: 2 },
      { enemies: ["ogre", "orc"], weight: 2 },
      { enemies: ["skeleton", "skeleton", "skeleton", "skeleton"] },
      { enemies: ["ogre", "ghoul"], minLevel: 7 },
      { enemies: ["ogre", "ogre"], minLevel: 7 },
      { enemies: ["ogre", "ghoul", "ghoul"], minLevel: 8 },
      { enemies: ["ghoul", "ghoul", "ghoul", "ghoul"], minLevel: 8 },
      { enemies: ["ogre", "ogre", "ghoul"], minLevel: 9 },
      { enemies: ["ogre", "ogre", "ogre"], minLevel: 10 },
      // Most heroes alone should flee or sneak past it.
      { enemies: ["troll"], minLevel: 7 },
    ],
  },
};

export const SCENARIOS: Record<ScenarioKey, ScenarioData> = {
  cold_start: { area: "boot_sector" },
  memory_banks: { area: "boot_sector" },
  dead_links: { area: "deep_net" },
  null_cathedral: { area: "deep_net" },
  ring_zero: { area: "kernel_abyss" },
  panic_pits: { area: "kernel_abyss" },
};

export const ROOMS: Record<RoomKey, RoomData> = {
  // Boot Sector · Cold Start
  edge_of_void: { scenario: "cold_start", exits: ["prompt_plaza"] },
  prompt_plaza: { scenario: "cold_start", exits: ["edge_of_void", "bios_hall"] },
  bios_hall: { scenario: "cold_start", exits: ["prompt_plaza", "stack_ruins"] },
  // Boot Sector · Memory Banks
  stack_ruins: { scenario: "memory_banks", exits: ["bios_hall", "heap_wastes"] },
  heap_wastes: { scenario: "memory_banks", exits: ["stack_ruins", "cache_shrine"], feature: "chest" },
  cache_shrine: { scenario: "memory_banks", exits: ["heap_wastes", "broken_bridge"], feature: "inscription" },
  // Deep Net · Dead Links
  broken_bridge: { scenario: "dead_links", exits: ["cache_shrine", "link_rot_marsh"] },
  link_rot_marsh: { scenario: "dead_links", exits: ["broken_bridge", "echo_server", "null_nave"] },
  echo_server: { scenario: "dead_links", exits: ["link_rot_marsh"], feature: "chest" },
  // Deep Net · Null Cathedral
  null_nave: { scenario: "null_cathedral", exits: ["link_rot_marsh", "daemon_crypt"] },
  daemon_crypt: { scenario: "null_cathedral", exits: ["null_nave", "root_altar"], feature: "inscription" },
  root_altar: { scenario: "null_cathedral", exits: ["daemon_crypt", "syscall_gate"] },
  // Kernel Abyss · Ring Zero
  syscall_gate: { scenario: "ring_zero", exits: ["root_altar", "interrupt_hall"] },
  interrupt_hall: { scenario: "ring_zero", exits: ["syscall_gate", "scheduler_wheel", "zombie_pens"] },
  scheduler_wheel: { scenario: "ring_zero", exits: ["interrupt_hall"], feature: "chest" },
  // Kernel Abyss · Panic Pits
  zombie_pens: { scenario: "panic_pits", exits: ["interrupt_hall", "core_dump"] },
  core_dump: { scenario: "panic_pits", exits: ["zombie_pens", "panic_throne"], feature: "inscription" },
  panic_throne: { scenario: "panic_pits", exits: ["core_dump"], boss: "wight" },
};

/** Where new heroes start, and where defeated heroes wake up until they make camp somewhere. */
export const START_ROOM: RoomKey = "edge_of_void";
