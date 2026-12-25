import { FieldGroup, NumberField } from "@/shared/components";
import { WORDS } from "@/lang";
import { idsOf, modifierOf, scoresOf, setScore, signed } from "@/shared/lib";
import type { FormProps } from "@/features/things/ThingsView/types";

interface AbilityScoresProps extends FormProps {
  /** A class has scores, 1 to 30, 10 when empty; a race adds whole numbers, -10 to 10, none when empty. */
  table: "classes" | "races";
}

/** One number per ability of the game, in the order of its table. Empty is saved as nothing. */
export function AbilityScores({ id, project, actions, table }: AbilityScoresProps) {
  const { data } = project.editing;
  const abilities = idsOf(data.abilities);
  if (abilities.length === 0) return null;
  const words = WORDS.things.ability;
  const isClass = table === "classes";
  const [min, max] = isClass ? [1, 30] : [-10, 10];
  const label = isClass ? words.scores : WORDS.things.race.scores;
  const scores = scoresOf(data, table, id);
  return (
    <FieldGroup label={label}>
      <div className="numbers">
        {abilities.map((ability) => {
          const score = scores[ability];
          const name = actions.nameOf(ability, "abilities");
          return (
            <NumberField
              key={ability}
              label={name}
              hint={isClass ? words.modifier(signed(modifierOf(score ?? 10))) : undefined}
              data-key={`abilities.${ability}`}
              value={score ?? null}
              min={min}
              max={max}
              isRequired={false}
              invalidText={WORDS.number(min, max)}
              onCommit={(next) => actions.run(id, setScore(data, table, id, ability, next === null || (!isClass && next === 0) ? null : next), name)}
            />
          );
        })}
      </div>
      <p className="hint">{isClass ? words.average : WORDS.things.race.scoresHint}</p>
    </FieldGroup>
  );
}
