import { FieldGroup, GameText, Link, Note } from "@/shared/components";
import { WORDS } from "@/lang";
import { addressOf, giverOf, rewardsOf, rowAt, setRewards, talkedIn } from "@/shared/lib";
import type { FormProps } from "@/features/things/ThingsView/types";
import { QuestObjectives } from "./QuestObjectives";
import { QuestRules } from "./QuestRules";
import { RewardRows } from "./RewardRows";

/** Something a person asks for: who gives it, what is said, what there is to do and what it gives. */
export function QuestForm(props: FormProps) {
  const { id, project, actions } = props;
  const { data } = project.editing;
  const words = WORDS.things.quest;
  const giver = giverOf(data, id);
  return (
    <>
      {giver === undefined ? (
        <Note tone="error">{words.noGiver}</Note>
      ) : (
        <p className="hint">
          {words.givenBy} <Link href={addressOf("npcs", giver)}>{actions.nameOf(giver, "npcs")}</Link>
        </p>
      )}
      <QuestLines {...props} />
      <QuestObjectives {...props} />
      <QuestRules {...props} />
      <RewardRows
        project={project}
        actions={actions}
        rewards={rewardsOf(data, id)}
        label={words.rewards}
        info={words.rewardsInfo}
        empty={words.noRewards}
        addLabel={words.addReward}
        removeLabel={words.removeReward}
        onChange={(next) => void actions.run(id, setRewards(data, id, next), words.rewards)}
      />
    </>
  );
}

const LINES = ["offer", "reminder", "done"] as const;

/** The words of the quest besides its name, and those of the people it asks to talk to. */
function QuestLines({ id, project, actions }: FormProps) {
  const { data, texts } = project.editing;
  const words = WORDS.things.quest;
  const said = (path: readonly string[]) => rowAt(texts, ["content", "quests", id, ...path]);
  return (
    <>
      {LINES.map((key) => (
        <FieldGroup key={key} label={words[key].label} info={words[key].info}>
          <GameText row={said([key])} placeholder={words[key].placeholder} isList={key === "offer"} />
        </FieldGroup>
      ))}
      {talkedIn(data, id).map((npc) => (
        <FieldGroup key={npc} label={words.talk(actions.nameOf(npc, "npcs"))}>
          <GameText row={said(["talk", npc])} placeholder={words.done.placeholder} />
        </FieldGroup>
      ))}
    </>
  );
}
