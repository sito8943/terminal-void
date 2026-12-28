import { useState } from "react";
import { FieldGroup } from "@/shared/components";
import { WORDS } from "@/lang";
import { scenariosIn } from "@/shared/lib";
import type { FormProps } from "@/features/things/ThingsView/types";
import { NewThingCard } from "@/features/things/ThingsView/NewThingCard";
import { SavesNow } from "@/features/things/ThingsView/SavesNow";
import { ThingCard } from "@/features/things/ThingsView/ThingCard";
import { cardOf, portraitsOf, problemsOfThing, shapeOf } from "@/features/things/ThingsView/utils";
import { AddScenarioDialog } from "./AddScenarioDialog";
import { ScenarioDialog } from "./ScenarioDialog";

/** The scenarios of an area, as cards that open a dialog to rename one and give it rooms, and one more to add a scenario: a new one, or one of another area. */
export function AreaScenarios({ id, project, actions }: FormProps) {
  const words = WORDS.things.area;
  const [isAdding, setIsAdding] = useState(false);
  const [editing, setEditing] = useState<string>();
  const scenarios = scenariosIn(project.editing.data, id);
  const shape = shapeOf("scenarios");
  return (
    <FieldGroup label={words.scenarios}>
      {scenarios.length === 0 && <p className="hint">{words.noScenarios}</p>}
      <div className="things__cards">
        {scenarios.map((scenario) => (
          <ThingCard
            key={scenario}
            table="scenarios"
            shape={shape}
            id={scenario}
            name={actions.nameOf(scenario, "scenarios")}
            {...cardOf(project, "scenarios", scenario, actions.nameOf)}
            picture={portraitsOf(project, "scenarios", scenario, actions.nameOf)[0]?.picture}
            problems={problemsOfThing(project, "scenarios", scenario).length}
            isOpen={false}
            onOpen={() => setEditing(scenario)}
          />
        ))}
        <NewThingCard label={words.addScenario} shape={shape} onClick={() => setIsAdding(true)} />
      </div>
      {/* The dialogs save for real: only the area's own fields wait for its Save. */}
      {editing !== undefined && <SavesNow table="areas">{(files, now) => <ScenarioDialog scenario={editing} area={id} project={files} actions={now} onClose={() => setEditing(undefined)} />}</SavesNow>}
      {isAdding && <SavesNow table="areas">{(files, now) => <AddScenarioDialog area={id} project={files} actions={now} onClose={() => setIsAdding(false)} />}</SavesNow>}
    </FieldGroup>
  );
}
