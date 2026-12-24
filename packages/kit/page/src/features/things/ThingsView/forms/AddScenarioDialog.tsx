import { Dialog } from "@sito/ui";
import { useState } from "react";
import { CLOSE_ICON, FormActions, SelectField, TextField } from "@/shared/components";
import type { ThingActions } from "@/features/things/hooks/useThings";
import { WORDS } from "@/lang";
import { addThing, dataEdit, idFrom, idsOf, takenIds, thingAt, type Project } from "@/shared/lib";

interface AddScenarioDialogProps {
  /** The area it goes to. */
  area: string;
  project: Project;
  actions: ThingActions;
  onClose: () => void;
}

/** A scenario for an area: a new one by its name, or one of another area, which comes with its rooms. */
export function AddScenarioDialog({ area, project, actions, onClose }: AddScenarioDialogProps) {
  const { data, texts, lang } = project.editing;
  const words = WORDS.things.area;
  const others = idsOf(data.scenarios).filter((scenario) => thingAt(data, "scenarios", scenario).area !== area);
  // "": a new one.
  const [picked, setPicked] = useState("");
  const [written, setWritten] = useState("");
  const [saving, setSaving] = useState(false);
  const name = written.trim();
  const isNew = picked === "";
  const isReady = isNew ? name !== "" && lang !== null : true;

  const labelOf = (scenario: string) => {
    const from = thingAt(data, "scenarios", scenario).area;
    const label = actions.nameOf(scenario, "scenarios");
    return from ? words.scenarioFrom(label, actions.nameOf(from, "areas")) : label;
  };

  const add = async () => {
    if (saving || !isReady) return;
    setSaving(true);
    const edits =
      isNew && lang !== null
        ? addThing(data, texts, { table: "scenarios", id: idFrom(name, takenIds(data, "scenarios"), WORDS.things.one.scenarios), names: { [lang]: name }, like: undefined, area })
        : [dataEdit(data, "scenarios", [picked, "area"], area)];
    const isAdded = await actions.run(area, edits, words.scenarios);
    setSaving(false);
    if (isAdded) onClose();
  };

  return (
    <Dialog
      open
      title={words.addScenario}
      closeLabel={WORDS.close}
      closeIcon={CLOSE_ICON}
      initialFocus="first-input"
      onClose={onClose}
      onSubmit={(event) => {
        event.preventDefault();
        return add();
      }}
    >
      <div className="form">
        {others.length > 0 && (
          <SelectField
            label={words.whichScenario}
            hint={isNew ? undefined : words.bringHint}
            data-key="scenario"
            value={picked}
            options={[{ value: "", label: words.newOne }, ...others.map((scenario) => ({ value: scenario, label: labelOf(scenario) }))]}
            onChange={setPicked}
          />
        )}
        {isNew && <TextField label={WORDS.map.fields.name} data-key="name" required value={written} onChange={(event) => setWritten(event.target.value)} />}
      </div>
      <FormActions submitText={isNew ? words.createScenario : words.bringIt} cancelText={WORDS.cancel} onCancel={onClose} isLoading={saving} canSubmit={isReady} />
    </Dialog>
  );
}
