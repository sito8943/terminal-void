import { WORDS } from "@/lang";
import { usersOfDamage } from "@/shared/lib";
import type { FormProps } from "@/features/things/ThingsView/types";
import { partShown } from "@/features/things/ThingsView/utils";
import { UsedBy } from "./UsedBy";

/** A damage type is only its name: here, what uses it. */
export function DamageTypeForm({ id, project, actions, part }: FormProps & { part?: string }) {
  const words = WORDS.things.damageType;
  if (!partShown(part)("used")) return null;
  const users = usersOfDamage(project.editing.data, id);
  const groups = [
    { label: words.weapons, table: "items", ids: users.weapons },
    { label: words.spells, table: "spells", ids: users.spells },
    { label: words.enemies, table: "enemies", ids: users.enemies },
    { label: words.enemyTypes, table: "enemyTypes", ids: users.enemyTypes },
    { label: WORDS.views.races, table: "races", ids: users.races },
  ] as const;
  return <UsedBy groups={groups} project={project} actions={actions} />;
}
