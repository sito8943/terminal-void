import { FieldGroup, Link } from "@/shared/components";
import { WORDS } from "@/lang";
import { addressOf, idsOf, scoresOf } from "@/shared/lib";
import type { FormProps } from "@/features/things/ThingsView/types";

/** An ability is only its names: here, the classes and races that have a score or a bonus in it. */
export function AbilityForm({ id, project, actions }: FormProps) {
  const { data } = project.editing;
  const groups = (["classes", "races"] as const).map((table) => ({ table, ids: idsOf(data[table]).filter((one) => id in scoresOf(data, table, one)) })).filter(({ ids }) => ids.length > 0);
  return (
    <FieldGroup label={WORDS.things.damageType.usedBy}>
      {groups.length === 0 && <p className="hint">{WORDS.things.damageType.noUsers}</p>}
      {groups.map(({ table, ids }) => (
        <div key={table}>
          <p className="hint">{WORDS.views[table]}</p>
          {ids.map((one) => (
            <Link key={one} className="link" href={addressOf(table, one)}>
              {actions.nameOf(one, table)}
            </Link>
          ))}
        </div>
      ))}
    </FieldGroup>
  );
}
