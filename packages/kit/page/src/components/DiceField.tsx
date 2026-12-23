import { WORDS } from "../lang";
import { rangeOfDice, readDice } from "../lib";
import { Field, useDraft, type Commit, type FieldProps } from "./core";

interface DiceFieldProps extends Omit<FieldProps, "hint"> {
  value: string;
  onCommit: Commit<string>;
}

/** Dice, like 2d4+2, and what they can roll: not everybody reads dice. */
export function DiceField({ label, isLabelHidden, error, warning, value, onCommit }: DiceFieldProps) {
  const { input, isWrong } = useDraft({ text: value, read: readDice, onCommit });
  const range = rangeOfDice(input.value);
  return (
    <Field {...{ label, isLabelHidden, warning }} hint={range && WORDS.dice.range(...range)} error={isWrong ? WORDS.dice.wrong : error}>
      {(control) => <input {...input} {...control} className="control control--number" autoComplete="off" spellCheck={false} />}
    </Field>
  );
}
