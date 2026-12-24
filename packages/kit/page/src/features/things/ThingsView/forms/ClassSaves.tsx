import { FieldGroup, Switch } from "@/shared/components";
import { WORDS } from "@/lang";
import { SAVES, savesOf, setSaves } from "@/shared/lib";
import type { FormProps } from "@/features/things/ThingsView/types";

/** The saves a class is good at: against enemy spells the hero adds proficiency to them. */
export function ClassSaves({ id, project, actions }: FormProps) {
  const words = WORDS.things.class;
  const { data } = project.editing;
  const saves = savesOf(data, id);
  return (
    <FieldGroup label={words.saves}>
      <p className="hint">{words.savesHint}</p>
      {SAVES.map((save) => (
        <Switch
          key={save}
          label={words.saveNames[save]}
          data-key={`saves.${save}`}
          isOn={saves.includes(save)}
          onChange={(next) => void actions.run(id, setSaves(data, id, next ? [...saves, save] : saves.filter((one) => one !== save)), words.saves)}
        />
      ))}
    </FieldGroup>
  );
}
