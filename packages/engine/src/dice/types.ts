/** Dice notation NdS+B. `count: 0` means a flat value (`bonus`). */
export interface Dice {
  count: number;
  sides: number;
  bonus: number;
}
