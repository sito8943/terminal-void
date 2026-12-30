import { WORDS } from "@/lang";
import { rangeOfDice, readDice } from "@/features/things/lib/dice";
import { Field, useDraft, type Commit, type FieldProps } from "@/shared/components/core";

interface DiceFieldProps extends Omit<FieldProps, "hint"> {
  /** Empty: none. */
  value: string;
  isRequired?: boolean;
  "data-key"?: string;
  /** `null`: it was emptied. */
  onCommit: Commit<string | null>;
}

/** Dice, like 2d4+2, and what they can roll: not everybody reads dice. */
export function DiceField({ label, isLabelHidden, info, error, warning, value, isRequired = false, onCommit, ...rest }: DiceFieldProps) {
  const { input, isWrong } = useDraft({ text: value, read: (text) => (text.trim() === "" && !isRequired ? null : readDice(text)), onCommit });
  const range = rangeOfDice(input.value);
  return (
    <Field {...{ label, isLabelHidden, info, warning }} hint={range && WORDS.dice.range(...range)} error={isWrong ? WORDS.dice.wrong : error}>
      {(control) => <input {...rest} {...input} {...control} className="control control--number" autoComplete="off" spellCheck={false} aria-required={isRequired} />}
    </Field>
  );
}
