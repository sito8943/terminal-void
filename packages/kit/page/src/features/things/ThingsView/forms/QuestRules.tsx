import { FieldGroup, RemovableList, SelectField, Switch } from "@/shared/components";
import { WORDS } from "@/lang";
import { idsOf, questsBefore, questSwitch, setQuestsBefore, setQuestSwitch, thingAt } from "@/shared/lib";
import type { FormProps } from "@/features/things/ThingsView/types";

const SWITCHES = ["inOrder", "deliver", "declinable"] as const;

/** How it goes: in order or not, handed in or not, and which quests come first. */
export function QuestRules({ id, project, actions }: FormProps) {
  const { data } = project.editing;
  const words = WORDS.things.quest;
  const quest = thingAt(data, "quests", id);
  const before = questsBefore(data, id);
  const name = (one: string) => actions.nameOf(one, "quests");
  const addable = idsOf(data.quests).filter((one) => one !== id && !before.includes(one));
  const change = (next: readonly string[]) => void actions.run(id, setQuestsBefore(data, id, next), words.after);
  return (
    <>
      {SWITCHES.map((key) => (
        <div key={key} className="field">
          <Switch label={words[key].label} info={words[key].info} data-key={key} isOn={questSwitch(quest, key)} onChange={(isOn) => void actions.run(id, setQuestSwitch(data, id, key, isOn), words[key].label)} />
        </div>
      ))}
      <FieldGroup label={words.after} info={words.afterInfo}>
        {before.length === 0 && <p className="hint">{words.noAfter}</p>}
        <RemovableList items={before.map((one) => ({ id: one, name: name(one) }))} removeLabel={words.removeAfter} onRemove={(one) => change(before.filter((other) => other !== one))} />
        {addable.length > 0 && (
          <SelectField label={words.addAfter} isLabelHidden data-key="after.add" value="" options={[{ value: "", label: words.addAfter }, ...addable.map((one) => ({ value: one, label: name(one) }))]} onChange={(one) => one && change([...before, one])} />
        )}
      </FieldGroup>
    </>
  );
}
