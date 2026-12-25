import { FieldGroup, Switch } from "@/shared/components";
import { WORDS } from "@/lang";
import { savesIn, savesOf, setSaves, type ScoreTable } from "@/shared/lib";
import type { FormProps } from "@/features/things/ThingsView/types";
import { saveName } from "@/features/things/ThingsView/utils";

interface SavesProps extends FormProps {
  table?: Extract<ScoreTable, "classes" | "enemies">;
}

/** The saves a class or an enemy is good at: against spells it adds proficiency to them. */
export function ClassSaves({ id, project, actions, table = "classes" }: SavesProps) {
  const words = table === "enemies" ? WORDS.things.enemy : WORDS.things.class;
  const { data } = project.editing;
  const saves = savesOf(data, table, id);
  return (
    <FieldGroup label={words.saves}>
      <p className="hint">{words.savesHint}</p>
      <div className="switches">
        {savesIn(data).map((save) => (
          <Switch
            key={save}
            label={saveName(data, save, actions.nameOf)}
            data-key={`saves.${save}`}
            isOn={saves.includes(save)}
            onChange={(next) => void actions.run(id, setSaves(data, table, id, next ? [...saves, save] : saves.filter((one) => one !== save)), words.saves)}
          />
        ))}
      </div>
    </FieldGroup>
  );
}
