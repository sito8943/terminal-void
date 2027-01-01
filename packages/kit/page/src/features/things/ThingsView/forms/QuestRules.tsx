import { FieldGroup, NumberField, Switch } from "@/shared/components";
import { PickedList } from "./PickedList";
import { WORDS } from "@/lang";
import { idsOf, questFor, questLevel, questsBefore, questSwitch, setQuestFor, setQuestLevel, setQuestsBefore, setQuestSwitch, thingAt } from "@/shared/lib";
import type { FormProps } from "@/features/things/ThingsView/types";

const SWITCHES = ["inOrder", "deliver", "declinable"] as const;
const MOST_LEVEL = 99;

/** How it goes: in order or not, handed in or not, which quests come first, and who can take it. */
export function QuestRules({ id, project, actions }: FormProps) {
  const { data } = project.editing;
  const words = WORDS.things.quest;
  const quest = thingAt(data, "quests", id);
  const before = questsBefore(data, id);
  return (
    <>
      {SWITCHES.map((key) => (
        <div key={key} className="field">
          <Switch label={words[key].label} info={words[key].info} data-key={key} isOn={questSwitch(quest, key)} onChange={(isOn) => void actions.run(id, setQuestSwitch(data, id, key, isOn), words[key].label)} />
        </div>
      ))}
      <PickedList
        label={words.after}
        info={words.afterInfo}
        empty={words.noAfter}
        add={words.addAfter}
        removeLabel={words.removeAfter}
        dataKey="after.add"
        picked={before}
        all={idsOf(data.quests).filter((one) => one !== id)}
        nameOf={(one) => actions.nameOf(one, "quests")}
        onChange={(next) => void actions.run(id, setQuestsBefore(data, id, next), words.after)}
      />
      <FieldGroup label={words.who}>
        {(["classes", "races"] as const).map((key) => (
          <PickedList
            key={key}
            label={words[key].label}
            info={words[key].info}
            empty={words[key].any}
            add={words[key].add}
            removeLabel={words[key].remove}
            dataKey={`${key}.add`}
            picked={questFor(data, id, key)}
            all={idsOf(data[key])}
            nameOf={(one) => actions.nameOf(one, key)}
            onChange={(next) => void actions.run(id, setQuestFor(data, id, key, next), words[key].label)}
          />
        ))}
        <NumberField
          label={words.minLevel.label}
          info={words.minLevel.info}
          data-key="minLevel"
          value={questLevel(data, id)}
          min={1}
          max={MOST_LEVEL}
          isRequired={false}
          invalidText={WORDS.number(1, MOST_LEVEL)}
          onCommit={(level) => void actions.run(id, setQuestLevel(data, id, level), words.minLevel.label)}
        />
      </FieldGroup>
    </>
  );
}
