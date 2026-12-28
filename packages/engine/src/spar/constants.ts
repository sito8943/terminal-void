/** What a room's `spar` leaves out: the same level, a loss that costs nothing, a tenth of the XP to the next level. */
export const SPAR_DEFAULTS = { levels: [0, 0], onLoss: "keep", xpShare: 0.1 } as const;
