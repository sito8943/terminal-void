import { FieldGroup, Link } from "@/shared/components";
import { WORDS } from "@/lang";
import { addressOf, type ThingTable } from "@/shared/lib";
import type { FormProps } from "@/features/things/ThingsView/types";
import { portraitsOf } from "@/features/things/ThingsView/utils";

export interface UsersGroup {
  label: string;
  table: ThingTable;
  ids: readonly string[];
}

/** What uses a thing, as small cards with the picture of each (its first letter until there is one), by table. */
export function UsedBy({ groups, project, actions }: Pick<FormProps, "project" | "actions"> & { groups: readonly UsersGroup[] }) {
  const words = WORDS.things.damageType;
  const used = groups.filter(({ ids }) => ids.length > 0);
  return (
    <FieldGroup label={words.usedBy}>
      {used.length === 0 && <p className="hint">{words.noUsers}</p>}
      {used.map(({ label, table, ids }) => (
        <div key={table} className="users">
          <p className="hint">{label}</p>
          <div className="users__cards">
            {ids.map((one) => {
              const name = actions.nameOf(one, table);
              const picture = portraitsOf(project, table, one, actions.nameOf).find((portrait) => portrait.picture)?.picture;
              return (
                <Link key={one} className="user" href={addressOf(table, one)}>
                  <span className="user__picture" aria-hidden="true">
                    {picture ? <img src={picture} alt="" loading="lazy" /> : name.charAt(0).toUpperCase()}
                  </span>
                  <span className="user__name">{name}</span>
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </FieldGroup>
  );
}
