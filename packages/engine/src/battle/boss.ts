import { BOSS_CHARGE_TURNS } from "../data";
import type { BattleEffects } from "../types";

/** The boss has gathered power: its next attack is the strong one. */
export const isCharged = ({ bossTurns }: BattleEffects): boolean => bossTurns > 0 && bossTurns % BOSS_CHARGE_TURNS === 0;
