import { NumberField } from "@/shared/components";
import { useChange } from "@/shared/hooks";
import { WORDS } from "@/lang";
import { dataEdit, problemsAt, valueAt, type Project } from "@/shared/lib";
import type { RuleLimits } from "@/features/dice/types";
import { chanceOf } from "@/features/dice/utils";

/** One number of data/rules.json, and how often a d20 does it. */
export function RuleNumber({ rule: { id, min, max, chance }, project: { editing, problems } }: { rule: RuleLimits; project: Project }) {
  const change = useChange();
  const { label, info } = WORDS.diceRules.rules[id];
  const value = valueAt(editing.data.rules, [id]);
  const now = typeof value === "number" ? value : null;
  return (
    <NumberField
      label={label}
      info={info}
      hint={chance && now !== null ? WORDS.diceRules.chance(chanceOf(chance, now)) : undefined}
      error={problemsAt(problems, `rules.${id}`)[0]?.message}
      data-key={id}
      value={now}
      min={min}
      max={max}
      isRequired
      invalidText={WORDS.number(min, max)}
      onCommit={(next) => change([dataEdit(editing.data, "rules", [id], next)], label)}
    />
  );
}
