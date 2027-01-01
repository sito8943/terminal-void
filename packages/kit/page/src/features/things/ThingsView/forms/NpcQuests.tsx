import { AutocompleteField, FieldGroup, Link } from "@/shared/components";
import { WORDS } from "@/lang";
import { addressOf, giverOf, idsOf, moved, questsOf, setQuests } from "@/shared/lib";
import type { FormProps } from "@/features/things/ThingsView/types";
import { OrderedRows } from "./OrderedRows";

/** The quests a person gives, the one they offer first on top. One somebody else gives is not offered here. */
export function NpcQuests({ id, project, actions }: FormProps) {
  const { data } = project.editing;
  const words = WORDS.things.npc;
  const quests = questsOf(data, id);
  const name = (quest: string) => actions.nameOf(quest, "quests");
  const free = idsOf(data.quests).filter((quest) => giverOf(data, quest) === undefined);
  const taken = idsOf(data.quests).filter((quest) => !quests.includes(quest) && !free.includes(quest));
  const change = (next: readonly string[]) => void actions.run(id, setQuests(data, id, next), words.quests);
  const rows = quests.map((quest) => ({
    key: quest,
    name: name(quest),
    content: <Link href={addressOf("quests", quest)}>{name(quest)}</Link>,
  }));
  return (
    <FieldGroup label={words.quests} info={words.questsInfo}>
      {quests.length === 0 && <p className="hint">{idsOf(data.quests).length === 0 ? words.noQuestsYet : words.noQuests}</p>}
      <OrderedRows rows={rows} removeLabel={words.removeQuest} onMove={(index, to) => change(moved(quests, index, to))} onRemove={(index) => change(quests.filter((_, at) => at !== index))} />
      {free.length > 0 && (
        <AutocompleteField label={words.addQuest} isLabelHidden data-key="quest.add" value="" options={[{ value: "", label: words.addQuest }, ...free.map((quest) => ({ value: quest, label: name(quest) }))]} onChange={(quest) => quest && change([...quests, quest])} />
      )}
      {taken.length > 0 && <p className="hint">{words.takenQuests(taken.map((quest) => words.takenBy(name(quest), actions.nameOf(giverOf(data, quest) ?? "", "npcs"))).join(", "))}</p>}
    </FieldGroup>
  );
}
