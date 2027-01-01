import { AutocompleteField } from "@/shared/components";
import { WORDS } from "@/lang";
import { groupOf, idsOf, typesInGroup, usersOfDamage } from "@/shared/lib";
import type { FormProps } from "@/features/things/ThingsView/types";
import { partShown } from "@/features/things/ThingsView/utils";
import { UsedBy } from "./UsedBy";

/** A damage type: the group it is in (or the types in it), and what uses it. */
export function DamageTypeForm({ id, project, actions, part }: FormProps & { part?: string }) {
  const { data } = project.editing;
  const words = WORDS.things.damageType;
  const shows = partShown(part);
  const nameOf = (type: string) => actions.nameOf(type, "damageTypes");
  const members = typesInGroup(data, id);
  const group = groupOf(data, id);
  // A group has none above it: only types out of any group can be one.
  const groups = idsOf(data.damageTypes).filter((type) => type !== id && groupOf(data, type) === undefined);
  const users = usersOfDamage(data, id);
  const used = [
    { label: words.types, table: "damageTypes", ids: members },
    { label: words.weapons, table: "items", ids: users.weapons },
    { label: words.spells, table: "spells", ids: users.spells },
    { label: WORDS.views.skills, table: "skills", ids: users.skills },
    { label: words.enemies, table: "enemies", ids: users.enemies },
    { label: words.enemyTypes, table: "enemyTypes", ids: users.enemyTypes },
    { label: WORDS.views.races, table: "races", ids: users.races },
  ] as const;
  return (
    <>
      {shows("overview") &&
        (members.length > 0 ? (
          <p className="hint">{words.isGroup(members.map(nameOf).join(", "))}</p>
        ) : (
          <AutocompleteField
            label={words.group}
            hint={words.groupHint}
            data-key="of"
            value={group ?? ""}
            options={[{ value: "", label: words.noGroup }, ...(group === undefined || groups.includes(group) ? groups : [group, ...groups]).map((one) => ({ value: one, label: nameOf(one) }))]}
            onChange={(next) => void actions.set(id, ["of"], next || null, words.group)}
          />
        ))}
      {shows("used") && <UsedBy groups={used} project={project} actions={actions} />}
    </>
  );
}
