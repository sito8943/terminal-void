import { FieldGroup, NumberField } from "@/shared/components";
import { WORDS } from "@/lang";
import { modifierOf, savesIn, scoresOf, setScore, signed, type ScoreTable } from "@/shared/lib";
import type { FormProps } from "@/features/things/ThingsView/types";
import { saveName } from "@/features/things/ThingsView/utils";

interface StatScoresProps extends FormProps {
  /** A class or an enemy has scores, 1 to 30, 10 when empty; a race adds whole numbers, -10 to 10, none when empty. */
  table: ScoreTable;
}

/** One number per stat of the game, in the order of its table (an enemy without the table: dexterity, constitution, wisdom). Empty is saved as nothing. */
export function StatScores({ id, project, actions, table }: StatScoresProps) {
  const { data } = project.editing;
  const stats = savesIn(data);
  if (table !== "enemies" && data.stats === undefined) return null;
  const words = WORDS.things.stat;
  const isRace = table === "races";
  const [min, max] = isRace ? [-10, 10] : [1, 30];
  const label = isRace ? WORDS.things.race.scores : table === "enemies" ? WORDS.things.enemy.scores : words.scores;
  const hint = isRace ? WORDS.things.race.scoresHint : table === "enemies" ? WORDS.things.enemy.scoresAverage : words.average;
  const scores = scoresOf(data, table, id);
  return (
    <FieldGroup label={label}>
      <div className="numbers">
        {stats.map((stat) => {
          const score = scores[stat];
          const name = saveName(data, stat, actions.nameOf);
          return (
            <NumberField
              key={stat}
              label={name}
              hint={isRace ? undefined : words.modifier(signed(modifierOf(score ?? 10)))}
              data-key={`stats.${stat}`}
              value={score ?? null}
              min={min}
              max={max}
              isRequired={false}
              invalidText={WORDS.number(min, max)}
              onCommit={(next) => actions.run(id, setScore(data, table, id, stat, next === null || (isRace && next === 0) ? null : next), name)}
            />
          );
        })}
      </div>
      <p className="hint">{hint}</p>
    </FieldGroup>
  );
}
