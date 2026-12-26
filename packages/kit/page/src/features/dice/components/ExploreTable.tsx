import { FieldGroup, NumberField, ProblemNote } from "@/shared/components";
import { useChange } from "@/shared/hooks";
import { WORDS } from "@/lang";
import { dataEdit, problemsAt, valueAt, type Project } from "@/shared/lib";
import { D20 } from "@/features/dice/constants";
import { eventChance, eventLimits, eventsOf, withEventMax } from "@/features/dice/utils";

const TABLE = "exploreTable";

/** The d20 of exploring: up to which roll each result goes. The last one takes the rest. */
export function ExploreTable({ project: { editing, problems } }: { project: Project }) {
  const change = useChange();
  const words = WORDS.diceRules.explore;
  const rows = eventsOf(valueAt(editing.data.rules, [TABLE]));
  const nameOf = (kind: string) => (Object.hasOwn(words.events, kind) ? words.events[kind as keyof typeof words.events] : kind);
  return (
    <FieldGroup label={words.label} info={words.info}>
      {rows ? (
        <div className="dice-rules__fields">
          {rows.map(({ kind, max }, index) => {
            const chance = WORDS.diceRules.chance(eventChance(rows, index));
            if (index === rows.length - 1)
              return (
                <div key={kind} className="field">
                  <span className="field__label">{nameOf(kind)}</span>
                  <span className="dice-rules__rest">{words.rest(D20)}</span>
                  <p className="hint">{chance}</p>
                </div>
              );
            const limits = eventLimits(rows, index);
            return (
              <NumberField
                key={kind}
                label={words.upTo(nameOf(kind))}
                hint={chance}
                data-key={`${TABLE}.${kind}`}
                value={max}
                {...limits}
                isRequired
                invalidText={WORDS.number(limits.min, limits.max)}
                onCommit={(next) => next === null || change([dataEdit(editing.data, "rules", [TABLE], withEventMax(rows, index, next))], words.label)}
              />
            );
          })}
        </div>
      ) : (
        <p className="hint">{words.broken}</p>
      )}
      {problemsAt(problems, `rules.${TABLE}`).map((problem) => (
        <ProblemNote key={problem.message} problem={problem} />
      ))}
    </FieldGroup>
  );
}
