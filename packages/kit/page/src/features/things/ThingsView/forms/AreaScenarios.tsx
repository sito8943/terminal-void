import { useState } from "react";
import { FieldGroup } from "@/shared/components";
import { WORDS } from "@/lang";
import { scenariosIn } from "@/shared/lib";
import type { FormProps } from "@/features/things/ThingsView/types";
import { NewThingCard } from "@/features/things/ThingsView/NewThingCard";
import { ThingCard } from "@/features/things/ThingsView/ThingCard";
import { cardOf, problemsOfThing, shapeOf } from "@/features/things/ThingsView/utils";
import { AddScenarioDialog } from "./AddScenarioDialog";

/** The scenarios of an area, as cards that open their pages, and one more to add a scenario: a new one, or one of another area. */
export function AreaScenarios({ id, project, actions }: FormProps) {
  const words = WORDS.things.area;
  const [isAdding, setIsAdding] = useState(false);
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
            picture={undefined}
            problems={problemsOfThing(project, "scenarios", scenario).length}
            isOpen={false}
          />
        ))}
        <NewThingCard label={words.addScenario} shape={shape} onClick={() => setIsAdding(true)} />
      </div>
      {isAdding && <AddScenarioDialog area={id} project={project} actions={actions} onClose={() => setIsAdding(false)} />}
    </FieldGroup>
  );
}
