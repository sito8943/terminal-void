import { FieldGroup, NumberField, ProblemNote, SelectField } from "@/shared/components";
import { useChange } from "@/shared/hooks";
import { WORDS } from "@/lang";
import { dataEdit, problemsAt, valueAt, type Project } from "@/shared/lib";
import { ADVANTAGE_WAYS } from "@/features/dice/constants";
import type { AdvantageWay } from "@/features/dice/types";
import { advantageOf } from "@/features/dice/utils";

const RULE = "advantage";
const WAYS = ["dice", "bonus"] as const;

/** What advantage and disadvantage do to a d20, in this game. */
export function AdvantageRule({ project: { editing, problems } }: { project: Project }) {
  const change = useChange();
  const words = WORDS.diceRules.advantage;
  const { way, amount } = advantageOf(valueAt(editing.data.rules, [RULE]));
  const { min, max } = ADVANTAGE_WAYS[way];
  const write = (next: AdvantageWay, number: number) => change([dataEdit(editing.data, "rules", [RULE], { [next]: number })], words.rule);
  return (
    <FieldGroup label={words.rule} info={words.ruleInfo}>
      <div className="dice-rules__fields">
        <SelectField
          label={words.way}
          data-key="advantage.way"
          value={way}
          options={WAYS.map((value) => ({ value, label: words.ways[value] }))}
          onChange={(value) => {
            const next = WAYS.find((one) => one === value);
            if (next) void write(next, ADVANTAGE_WAYS[next].usual);
          }}
        />
        <NumberField
          key={way}
          label={words.amount[way]}
          data-key="advantage.amount"
          value={amount}
          min={min}
          max={max}
          isRequired
          invalidText={WORDS.number(min, max)}
          onCommit={(next) => next === null || write(way, next)}
        />
      </div>
      {problemsAt(problems, `rules.${RULE}`).map((problem) => (
        <ProblemNote key={problem.message} problem={problem} />
      ))}
    </FieldGroup>
  );
}
