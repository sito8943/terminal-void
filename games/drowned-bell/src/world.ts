// World map: areas → scenarios → rooms. Rooms link through exits, always both ways.

import type { Area, Room, Scenario } from "./types";

export const AREA_KEYS = ["flooded_village", "bell_trench"] as const;
export type AreaKey = (typeof AREA_KEYS)[number];

export const SCENARIO_KEYS = ["low_street", "sunken_stair"] as const;
export type ScenarioKey = (typeof SCENARIO_KEYS)[number];

export const ROOM_KEYS = ["old_quay", "eel_street", "wreck_yard", "salt_chapel", "trench_stair", "bell_floor"] as const;
export type RoomKey = (typeof ROOM_KEYS)[number];

export const AREAS: Record<AreaKey, Area> = {
  flooded_village: {
    levels: [1, 3],
    groups: [
      { enemies: ["reef_crab"], weight: 3 },
      { enemies: ["needle_fish", "needle_fish"], weight: 2 },
      { enemies: ["needle_fish", "needle_fish", "needle_fish"], minLevel: 2 },
      { enemies: ["drowned_sailor"], minLevel: 2, weight: 2 },
      { enemies: ["reef_crab", "needle_fish"], minLevel: 2 },
      { enemies: ["reef_crab", "reef_crab"], minLevel: 3 },
    ],
  },
  bell_trench: {
    levels: [3, 5],
    groups: [
      { enemies: ["drowned_sailor"], weight: 2 },
      { enemies: ["needle_fish", "needle_fish", "needle_fish"] },
      { enemies: ["kelp_strangler"], minLevel: 3, weight: 2 },
      { enemies: ["drowned_sailor", "drowned_sailor"], minLevel: 3 },
      { enemies: ["kelp_strangler", "needle_fish"], minLevel: 4 },
    ],
  },
};

export const SCENARIOS: Record<ScenarioKey, Scenario> = {
  low_street: { area: "flooded_village" },
  sunken_stair: { area: "bell_trench" },
};

export const ROOMS: Record<RoomKey, Room> = {
  old_quay: { scenario: "low_street", exits: ["eel_street"] },
  eel_street: { scenario: "low_street", exits: ["old_quay", "wreck_yard", "salt_chapel"] },
  wreck_yard: { scenario: "low_street", exits: ["eel_street"], feature: "wreck" },
  salt_chapel: { scenario: "low_street", exits: ["eel_street", "trench_stair"], feature: "vigil_lamp" },
  trench_stair: { scenario: "sunken_stair", exits: ["salt_chapel", "bell_floor"] },
  bell_floor: { scenario: "sunken_stair", exits: ["trench_stair"], boss: "sexton" },
};

/** Where new heroes start, and where defeated heroes wake up until they make camp somewhere. */
export const START_ROOM: RoomKey = "old_quay";
