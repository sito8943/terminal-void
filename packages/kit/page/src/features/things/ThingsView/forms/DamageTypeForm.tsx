import { FieldGroup, Link } from "@/shared/components";
import { WORDS } from "@/lang";
import { addressOf, usersOfDamage } from "@/shared/lib";
import type { FormProps } from "@/features/things/ThingsView/types";

/** A damage type is only its name: here, what uses it. */
export function DamageTypeForm({ id, project, actions }: FormProps) {
  const words = WORDS.things.damageType;
  const users = usersOfDamage(project.editing.data, id);
  const groups = [
    { label: words.weapons, table: "items", ids: users.weapons },
    { label: words.spells, table: "spells", ids: users.spells },
    { label: words.enemies, table: "enemies", ids: users.enemies },
    { label: words.enemyTypes, table: "enemyTypes", ids: users.enemyTypes },
    { label: WORDS.views.races, table: "races", ids: users.races },
  ] as const;
  const used = groups.filter(({ ids }) => ids.length > 0);
  return (
    <FieldGroup label={words.usedBy}>
      {used.length === 0 && <p className="hint">{words.noUsers}</p>}
      {used.map(({ label, table, ids }) => (
        <div key={table}>
          <p className="hint">{label}</p>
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
