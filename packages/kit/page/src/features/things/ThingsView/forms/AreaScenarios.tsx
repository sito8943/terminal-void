import { faPlus } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Button } from "@sito/ui";
import { useState } from "react";
import { FieldGroup, SelectField, TextField } from "@/shared/components";
import { WORDS } from "@/lang";
import { addThing, dataEdit, idFrom, idsOf, scenariosIn, takenIds, thingAt } from "@/shared/lib";
import type { FormProps } from "@/features/things/ThingsView/types";
import { ThingCard } from "@/features/things/ThingsView/ThingCard";
import { cardOf, problemsOfThing, shapeOf } from "@/features/things/ThingsView/utils";

/** The scenarios of an area: each opens its page; one from another area can come here, with its rooms, or a new one starts here. */
export function AreaScenarios({ id, project, actions }: FormProps) {
  const { data, texts, lang } = project.editing;
  const words = WORDS.things.area;
  const [written, setWritten] = useState("");
  const scenarios = scenariosIn(data, id);
  const others = idsOf(data.scenarios).filter((scenario) => !scenarios.includes(scenario));
  const fromOf = (scenario: string) => thingAt(data, "scenarios", scenario).area;
  const name = written.trim();

  const create = async () => {
    if (!name || lang === null) return;
    const scenario = idFrom(name, takenIds(data, "scenarios"), WORDS.things.one.scenarios);
    const isAdded = await actions.run(id, addThing(data, texts, { table: "scenarios", id: scenario, names: { [lang]: name }, like: undefined, area: id }), words.scenarios);
    if (isAdded) setWritten("");
  };

  return (
    <FieldGroup label={words.scenarios}>
      {scenarios.length === 0 && <p className="hint">{words.noScenarios}</p>}
      {scenarios.length > 0 && (
        <div className="things__cards">
          {scenarios.map((scenario) => (
            <ThingCard
              key={scenario}
              table="scenarios"
              shape={shapeOf("scenarios")}
              id={scenario}
              name={actions.nameOf(scenario, "scenarios")}
              {...cardOf(project, "scenarios", scenario, actions.nameOf)}
              picture={undefined}
              problems={problemsOfThing(project, "scenarios", scenario).length}
              isOpen={false}
            />
          ))}
        </div>
      )}
      {others.length > 0 && (
        <SelectField
          label={words.bringScenario}
          isLabelHidden
          hint={words.bringHint}
          data-key="bring-scenario"
          value=""
          options={[
            { value: "", label: words.bringScenario },
            ...others.map((scenario) => {
              const from = fromOf(scenario);
              const label = actions.nameOf(scenario, "scenarios");
              return { value: scenario, label: from ? words.scenarioFrom(label, actions.nameOf(from, "areas")) : label };
            }),
          ]}
          onChange={(scenario) => scenario && void actions.run(id, [dataEdit(data, "scenarios", [scenario, "area"], id)], words.scenarios)}
        />
      )}
      <form
        className="add-row"
        onSubmit={(event) => {
          event.preventDefault();
          void create();
        }}
      >
        <TextField label={words.newScenario} data-key="new-scenario" value={written} onChange={(event) => setWritten(event.target.value)} />
        <Button type="submit" variant="outlined" disabled={!name || lang === null}>
          <FontAwesomeIcon icon={faPlus} />
          {words.createScenario}
        </Button>
      </form>
    </FieldGroup>
  );
}
