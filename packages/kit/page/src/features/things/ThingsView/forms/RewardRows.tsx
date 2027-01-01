import { AutocompleteField, FieldGroup, NumberField, PickedList, RemovableList, SelectField } from "@/shared/components";
import { WORDS } from "@/lang";
import { idsOf, percentOf, shareOf, textsOf } from "@/shared/lib";
import { DiceField } from "@/features/things/components/DiceField";
import type { FormProps } from "@/features/things/ThingsView/types";
import { firstReward, numberOf, REWARD_KINDS, REWARD_ONLY, withClasses, withOnly, type Reward, type RewardKind } from "./rewards";

interface RewardRowsProps extends Pick<FormProps, "project" | "actions"> {
  rewards: readonly Reward[];
  label: string;
  info: string;
  /** What to say when there is none. */
  empty: string;
  addLabel: string;
  removeLabel: (what: string) => string;
  onChange: (rewards: readonly Reward[]) => void;
}

/** Things given: what a person gives, or what completing a quest does. The same building blocks as the rewards of something to try in a room. */
export function RewardRows({ project, actions, rewards, label, info, empty, addLabel, removeLabel, onChange }: RewardRowsProps) {
  const words = WORDS.things.npc;
  const items = idsOf(project.editing.data.items);
  const classes = idsOf(project.editing.data.classes);
  const edit = (index: number, patch: Reward) => onChange(rewards.map((reward, at) => (at === index ? { ...reward, ...patch } : reward)));
  const names = (reward: Reward) => (typeof reward.do === "string" && reward.do in words.kinds ? words.kinds[reward.do as RewardKind] : String(reward.do));
  const rows = rewards.map((reward, index) => ({
    id: String(reward.do),
    name: names(reward),
    field: (
      <div className="numbers">
        {reward.do === "loot" && (
          <>
            <AutocompleteField label={words.item} data-key={`${index}.item`} value={typeof reward.item === "string" ? reward.item : ""} options={items.map((item) => ({ value: item, label: actions.nameOf(item, "items") }))} onChange={(item) => void edit(index, { item })} />
            <NumberField label={words.itemFrom} hint={words.itemFromHint} data-key={`${index}.itemFrom`} value={numberOf(reward.itemFrom)} min={1} max={20} isRequired invalidText={WORDS.number(1, 20)} onCommit={(next) => next !== null && void edit(index, { itemFrom: next })} />
            <DiceField label={words.gold} data-key={`${index}.gold`} isRequired value={typeof reward.gold === "string" ? reward.gold : ""} onCommit={(next) => next !== null && void edit(index, { gold: next })} />
          </>
        )}
        {reward.do === "mana" && <NumberField label={words.sides} data-key={`${index}.sides`} value={numberOf(reward.sides)} min={2} max={100} isRequired invalidText={WORDS.number(2, 100)} onCommit={(next) => next !== null && void edit(index, { sides: next })} />}
        {reward.do === "xp" && (
          <NumberField
            label={words.share}
            data-key={`${index}.share`}
            value={typeof reward.share === "number" ? percentOf(reward.share) : null}
            min={1}
            max={100}
            isDecimal
            isRequired
            invalidText={WORDS.percent}
            onCommit={(percent) => percent !== null && void edit(index, { share: shareOf(percent) })}
          />
        )}
        <SelectField
          label={words.only}
          data-key={`${index}.only`}
          value={typeof reward.only === "string" ? reward.only : ""}
          options={[{ value: "", label: words.everyone }, ...REWARD_ONLY.map((value) => ({ value, label: words[value] }))]}
          onChange={(only) => void onChange(rewards.map((one, at) => (at === index ? withOnly(one, only) : one)))}
        />
        <PickedList
          label={words.classes}
          info={words.classesInfo}
          empty={words.anyClass}
          add={words.addClass}
          removeLabel={words.removeClass}
          dataKey={`${index}.classes.add`}
          picked={textsOf(reward.classes)}
          all={classes}
          nameOf={(cls) => actions.nameOf(cls, "classes")}
          onChange={(next) => void onChange(rewards.map((one, at) => (at === index ? withClasses(one, next) : one)))}
        />
      </div>
    ),
  }));
  return (
    <FieldGroup label={label} info={info}>
      {rewards.length === 0 && <p className="hint">{empty}</p>}
      <RemovableList items={rows} removeLabel={removeLabel} onRemove={(_, index) => void onChange(rewards.filter((__, at) => at !== index))} />
      <SelectField
        label={addLabel}
        isLabelHidden
        data-key="give"
        value=""
        options={[{ value: "", label: addLabel }, ...REWARD_KINDS.filter((kind) => kind !== "loot" || items.length > 0).map((kind) => ({ value: kind, label: words.kinds[kind] }))]}
        onChange={(kind) => kind && void onChange([...rewards, firstReward(kind as RewardKind, items[0])])}
      />
    </FieldGroup>
  );
}
