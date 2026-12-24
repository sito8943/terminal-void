import { FieldGroup, Link, NumberField } from "@/shared/components";
import { WORDS } from "@/lang";
import { addressOf, maxLevelOf, scenariosIn, thingAt } from "@/shared/lib";
import type { PartProps } from "@/features/things/ThingsView/types";
import { AreaGroups } from "./AreaGroups";
import { partShown } from "@/features/things/ThingsView/utils";

/** A part of the world: its levels, who shows up in it and its scenarios. */
export function AreaForm({ part, ...props }: PartProps) {
  const { id, project, actions } = props;
  const shows = partShown(part);
  const { data } = project.editing;
  const words = WORDS.things.area;
  const maxLevel = maxLevelOf(data);
  const [first = 1, last = maxLevel] = thingAt(data, "areas", id).levels ?? [];
  const save = (levels: readonly [number, number]) => actions.set(id, ["levels"], levels, words.levels);
  const scenarios = scenariosIn(data, id);
  return (
    <>
      {shows("overview") && (
        <FieldGroup label={words.levels}>
          <p className="hint">{words.levelsHint}</p>
          <div className="numbers">
            <NumberField label={words.from} data-key="levels-from" value={first} min={1} max={last} isRequired invalidText={WORDS.number(1, last)} onCommit={(next) => next !== null && save([next, last])} />
            <NumberField label={words.to} data-key="levels-to" value={last} min={first} max={maxLevel} isRequired invalidText={WORDS.number(first, maxLevel)} onCommit={(next) => next !== null && save([first, next])} />
          </div>
        </FieldGroup>
      )}
      {shows("groups") && <AreaGroups {...props} />}
      {shows("scenarios") && (
        <FieldGroup label={words.scenarios}>
          {scenarios.length === 0 && <p className="hint">{words.noScenarios}</p>}
          {scenarios.map((scenario) => (
            <Link key={scenario} className="link" href={addressOf("scenarios", scenario)}>
              {actions.nameOf(scenario, "scenarios")}
            </Link>
          ))}
        </FieldGroup>
      )}
    </>
  );
}
