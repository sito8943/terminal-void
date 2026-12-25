import { Dialog } from "@sito/ui";
import { useState } from "react";
import { CLOSE_ICON, FormActions, TextField } from "@/shared/components";
import type { ThingActions } from "@/features/things/hooks/useThings";
import { WORDS } from "@/lang";
import { addThing, idFrom, takenIds, type Project } from "@/shared/lib";

interface AddScenarioDialogProps {
  /** The area it goes to. */
  area: string;
  project: Project;
  actions: ThingActions;
  onClose: () => void;
}

/** A new scenario for an area, by its name. */
export function AddScenarioDialog({ area, project, actions, onClose }: AddScenarioDialogProps) {
  const { data, texts, lang } = project.editing;
  const words = WORDS.things.area;
  const [written, setWritten] = useState("");
  const [saving, setSaving] = useState(false);
  const name = written.trim();
  const isReady = name !== "" && lang !== null;

  const add = async () => {
    if (saving || !isReady || lang === null) return;
    setSaving(true);
    const edits = addThing(data, texts, { table: "scenarios", id: idFrom(name, takenIds(data, "scenarios"), WORDS.things.one.scenarios), names: { [lang]: name }, like: undefined, area });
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
        <TextField label={WORDS.map.fields.name} data-key="name" required value={written} onChange={(event) => setWritten(event.target.value)} />
      </div>
      <FormActions submitText={words.createScenario} cancelText={WORDS.cancel} onCancel={onClose} isLoading={saving} canSubmit={isReady} />
    </Dialog>
  );
}
