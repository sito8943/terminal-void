/** What an item gave back: the amount really restored, its dice and what they rolled. */
export interface Restored {
  amount: number;
  dice: string;
  diceRoll: number;
}

/** What drinking restored: at least one of the two. */
export type Drunk = { hp: Restored; mp?: undefined } | { hp?: undefined; mp: Restored } | { hp: Restored; mp: Restored };
