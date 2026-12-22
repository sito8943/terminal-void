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
    enemies: ["slime", "goblin"],
    groupSizes: [1, 1, 1, 2],
    groups: [
      { enemies: ["slime", "slime"] },
      { enemies: ["slime", "goblin"] },
      { enemies: ["slime", "kobold"] },
      { enemies: ["kobold", "kobold"], minLevel: 2 },
      { enemies: ["goblin", "kobold"], minLevel: 3 },
    ],
  },
  deep_net: {
    enemies: ["goblin", "wolf", "orc"],
    groupSizes: [1, 1, 2, 3],
    groups: [
      { enemies: ["kobold", "kobold"] },
      { enemies: ["goblin", "kobold"] },
      { enemies: ["wolf", "wolf"], minLevel: 5 },
      { enemies: ["orc", "kobold"], minLevel: 5 },
      { enemies: ["kobold", "kobold", "kobold"] },
      { enemies: ["goblin", "kobold", "kobold"], minLevel: 5 },
      { enemies: ["wolf", "kobold", "kobold"], minLevel: 7 },
    ],
  },
  kernel_abyss: {
    enemies: ["skeleton", "ghoul", "ogre", "troll"],
    groupSizes: [1, 1, 2, 3],
    groupsBelow: 1,
    groups: [
      { enemies: ["skeleton", "skeleton"] },
      { enemies: ["ogre", "kobold"] },
      { enemies: ["troll", "goblin"] },
      { enemies: ["skeleton", "kobold", "kobold"] },
      { enemies: ["ghoul", "kobold", "kobold"] },
      { enemies: ["goblin", "goblin", "goblin"], minLevel: 5 },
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
  panic_throne: { scenario: "panic_pits", exits: ["core_dump"], boss: "lich" },
};

/** Where new heroes start, and where defeated heroes wake up until they make camp somewhere. */
export const START_ROOM: RoomKey = "edge_of_void";
