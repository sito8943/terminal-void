import { Tooltip } from "@sito/ui";
import { useState } from "react";
import { FieldGroup, InfoTip, SelectField } from "@/shared/components";
import { WORDS } from "@/lang";
import { chancesAt, enemyGroupsOf, idsOf, maxLevelOf, roomsIn, scenariosIn, setGroups, thingAt, type GroupData } from "@/shared/lib";
import type { FormProps } from "@/features/things/ThingsView/types";
import { AreaGroup } from "./AreaGroup";

/** A column's name; with a hint, it says more on hover. */
const head = (label: string, hint?: string) =>
  hint ? (
    <Tooltip label={hint} side="bottom">
      <span className="groups__hinted">{label}</span>
    </Tooltip>
  ) : (
    <span>{label}</span>
  );

/** The groups of enemies of an area, and how likely each one is for a hero of some level. */
export function AreaGroups({ id, project, actions }: FormProps) {
  const { data } = project.editing;
  const words = WORDS.things.area;
  const maxLevel = maxLevelOf(data);
  const [level, setLevel] = useState(thingAt(data, "areas", id).levels?.[0] ?? 1);
  const groups = enemyGroupsOf(data, id);
  const chances = chancesAt(data, id, groups, level);
  const enemyName = (enemy: string) => actions.nameOf(enemy, "enemies");
  // Bosses wait in a room.
  const enemies = idsOf(data.enemies).filter((enemy) => thingAt(data, "enemies", enemy).boss !== true).map((value) => ({ value, label: enemyName(value) }));
  const places = scenariosIn(data, id).map((scenario) => ({ scenario, rooms: roomsIn(data, scenario) }));
  const placeName = (one: string, from: "scenarios" | "rooms") => actions.nameOf(one, from);
  const save = (next: readonly GroupData[]) => actions.run(id, setGroups(data, id, next), words.groups);
  const add = (enemy: string) => void save([...groups, { enemies: [enemy] }]);
  const remove = (index: number) => void save(groups.filter((_, i) => i !== index));

  return (
    <FieldGroup label={words.groups}>
      <p className="hint">{groups.length > 0 ? words.groupsHint : words.noGroups}</p>
      {groups.length > 0 && (
        <div className="groups">
          <div className="groups__head">
            {head(words.enemiesHead)}
            {head(words.where, words.whereHead)}
            {head(words.levelsHead, words.levelsHeadHint)}
            {head(words.weight, words.weightHint)}
            <span className="groups__level">
              <SelectField
                label={words.heroLevel}
                isLabelHidden
                data-key="hero-level"
                value={String(level)}
                options={Array.from({ length: maxLevel }, (_, i) => ({ value: String(i + 1), label: words.chanceAt(i + 1) }))}
                onChange={(next) => setLevel(Number(next))}
              />
            </span>
            <InfoTip text={words.chanceHint} />
          </div>
          {groups.map((group, index) => (
            <AreaGroup
              key={index}
              group={group}
              number={index + 1}
              chance={chances[index] ?? null}
              maxLevel={maxLevel}
              enemies={enemies}
              nameOf={enemyName}
              places={places}
              placeName={placeName}
              onChange={(next) => save(groups.map((own, i) => (i === index ? next : own)))}
              onRemove={() => remove(index)}
            />
          ))}
        </div>
      )}
      <span className="groups__add">
        <SelectField label={words.newGroup} isLabelHidden data-key="new-group" value="" options={[{ value: "", label: words.newGroup }, ...enemies]} onChange={(enemy) => enemy && add(enemy)} />
      </span>
    </FieldGroup>
  );
}
