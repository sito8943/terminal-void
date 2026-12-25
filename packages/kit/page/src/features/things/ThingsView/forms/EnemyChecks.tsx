import { FieldGroup, NumberField } from "@/shared/components";
import { WORDS } from "@/lang";
import { idsOf, thingAt } from "@/shared/lib";
import type { FormProps } from "@/features/things/ThingsView/types";

/** Its bonus in each check of the game: how well it hides from the hero (sneak) and hears them (spot). Empty: its stat's modifier. */
export function EnemyChecks({ id, project, actions }: FormProps) {
  const { data } = project.editing;
  const checks = idsOf(data.checks);
  if (checks.length === 0) return null;
  const words = WORDS.things.enemy;
  const own = thingAt(data, "enemies", id).checks ?? {};
  return (
    <FieldGroup label={words.checks}>
      <div className="numbers">
        {checks.map((check) => (
          <NumberField
            key={check}
            label={check}
            data-key={`checks.${check}`}
            value={own[check] ?? null}
            min={-10}
            max={30}
            isRequired={false}
            invalidText={WORDS.number(-10, 30)}
            onCommit={(next) => void actions.set(id, ["checks", check], next, words.checks)}
          />
        ))}
      </div>
      <p className="hint">{words.checksHint}</p>
    </FieldGroup>
  );
}
