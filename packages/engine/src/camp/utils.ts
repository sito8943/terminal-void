import { REST_AMBUSH_BASE, REST_AMBUSH_CAP } from "../data";

/** Highest watch roll that still means an ambush, after `turns` rests in this camp. */
export const ambushMax = (turns: number): number => Math.min(REST_AMBUSH_BASE + turns, REST_AMBUSH_CAP);
