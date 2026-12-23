import type { GameData } from "../game-data";

/** Highest watch roll that still means an ambush, after `turns` rests in this camp. */
export const ambushMax = ({ rules }: GameData, turns: number): number =>
  Math.min(rules.restAmbushBase + turns, rules.restAmbushCap);
