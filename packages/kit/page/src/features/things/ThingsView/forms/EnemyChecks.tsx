import { FieldGroup, NumberField } from "@/shared/components";
import { WORDS } from "@/lang";
import { idsOf, tableOf, thingAt } from "@/shared/lib";
import type { FormProps } from "@/features/things/ThingsView/types";
import { saveName } from "@/features/things/ThingsView/utils";

/** Its bonus in each check of the game: how well it hides from the hero (sneak) and hears them (spot). Empty: its stat's modifier. */
export function EnemyChecks({ id, project, actions }: FormProps) {
  const { data } = project.editing;
  const checks = idsOf(data.checks);
  if (checks.length === 0) return null;
  const words = WORDS.things.enemy;
  const own = thingAt(data, "enemies", id).checks ?? {};
  const infoOf = (check: string) => {
    const { stat, opposedBy } = tableOf(tableOf(data.checks)[check]);
    const statName = typeof stat === "string" ? saveName(data, stat, actions.nameOf) : "";
    return words.checkInfo(actions.nameOf(check, "checks"), statName, typeof opposedBy === "string" ? actions.nameOf(opposedBy, "checks") : undefined);
  };
  return (
    <FieldGroup label={words.checks}>
      <div className="numbers">
        {checks.map((check) => (
          <NumberField
            key={check}
            label={actions.nameOf(check, "checks")}
            info={infoOf(check)}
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
    </FieldGroup>
  );
}
