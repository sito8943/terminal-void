/** As the game's files write them (packages/loader reads the same): "2d4+2". */
const DICE = /^([1-9]\d?)d([1-9]\d{0,2})([+-]\d{1,3})?$/i;

const partsOfDice = (text: string) => {
  const [, count, sides, bonus = "0"] = DICE.exec(text.replace(/\s/g, "")) ?? [];
  return count && sides ? { count: Number(count), sides: Number(sides), bonus: Number(bonus) } : undefined;
};

/** Dice someone wrote, as they go in the file. Undefined: they aren't dice. */
export function readDice(text: string): string | undefined {
  const dice = partsOfDice(text);
  return dice && `${dice.count}d${dice.sides}${dice.bonus === 0 ? "" : (dice.bonus > 0 ? "+" : "") + String(dice.bonus)}`;
}

/** The lowest and the highest they can roll. */
export function rangeOfDice(text: string): readonly [number, number] | undefined {
  const dice = partsOfDice(text);
  return dice && [dice.count + dice.bonus, dice.count * dice.sides + dice.bonus];
}
