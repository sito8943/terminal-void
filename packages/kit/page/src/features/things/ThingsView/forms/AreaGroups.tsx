import { useState } from "react";
import { FieldGroup, SelectField } from "@/shared/components";
import { WORDS } from "@/lang";
import { chancesAt, enemyGroupsOf, idsOf, maxLevelOf, setGroups, thingAt, type GroupData } from "@/shared/lib";
import type { FormProps } from "@/features/things/ThingsView/types";
import { AreaGroup } from "./AreaGroup";

/** The groups of enemies of an area, and how likely each one is for a hero of some level. */
export function AreaGroups({ id, project, actions }: FormProps) {
  const { data } = project.editing;
  const words = WORDS.things.area;
  const maxLevel = maxLevelOf(data);
  const [level, setLevel] = useState(thingAt(data, "areas", id).levels?.[0] ?? 1);
  const [openGroup, setOpenGroup] = useState<number>();
  const groups = enemyGroupsOf(data, id);
  const chances = chancesAt(groups, level);
  const enemyName = (enemy: string) => actions.nameOf(enemy, "enemies");
  // Bosses wait in a room.
  const enemies = idsOf(data.enemies).filter((enemy) => thingAt(data, "enemies", enemy).boss !== true).map((value) => ({ value, label: enemyName(value) }));
  const save = (next: readonly GroupData[]) => actions.run(id, setGroups(data, id, next), words.groups);
  const add = async (enemy: string) => {
    if (await save([...groups, { enemies: [enemy] }])) setOpenGroup(groups.length);
  };
  const remove = async (index: number) => {
    if (await save(groups.filter((_, i) => i !== index))) setOpenGroup(undefined);
  };

  return (
    <FieldGroup label={words.groups}>
      <p className="hint">{groups.length > 0 ? words.groupsHint : words.noGroups}</p>
      {groups.length > 0 && (
        <SelectField
          label={words.heroLevel}
          data-key="hero-level"
          value={String(level)}
          options={Array.from({ length: maxLevel }, (_, i) => ({ value: String(i + 1), label: words.level(i + 1) }))}
          onChange={(next) => setLevel(Number(next))}
        />
      )}
      {groups.map((group, index) => (
        <AreaGroup
          key={index}
          group={group}
          number={index + 1}
          chance={chances[index] ?? null}
          maxLevel={maxLevel}
          enemies={enemies}
          nameOf={enemyName}
          isOpen={index === openGroup}
          onToggle={() => setOpenGroup(index === openGroup ? undefined : index)}
          onChange={(next) => save(groups.map((own, i) => (i === index ? next : own)))}
          onRemove={() => void remove(index)}
        />
      ))}
      <SelectField label={words.newGroup} isLabelHidden data-key="new-group" value="" options={[{ value: "", label: words.newGroup }, ...enemies]} onChange={(enemy) => enemy && void add(enemy)} />
    </FieldGroup>
  );
}
