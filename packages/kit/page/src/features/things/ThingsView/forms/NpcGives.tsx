import { FieldGroup, NumberField, RemovableList, SelectField } from "@/shared/components";
import { WORDS } from "@/lang";
import { givesOf, idsOf, percentOf, setGives, shareOf } from "@/shared/lib";
import { DiceField } from "@/features/things/components/DiceField";
import type { FormProps } from "@/features/things/ThingsView/types";

type Reward = Readonly<Record<string, unknown>>;
type Kind = "loot" | "mana" | "xp";
const KINDS: readonly Kind[] = ["loot", "mana", "xp"];
const ONLY = ["casters", "others"] as const;

/** Each kind of gift starts small; the rest is for the maker to change. */
const FIRST = (kind: Kind, item: string | undefined): Reward => (kind === "loot" ? { do: "loot", item: item ?? "", itemFrom: 1, gold: "1d6" } : kind === "mana" ? { do: "mana", sides: 4 } : { do: "xp", share: 0.1 });

/** Everyone is the same as not saying it. */
const withOnly = (reward: Reward, only: string): Reward => Object.fromEntries([...Object.entries(reward).filter(([key]) => key !== "only"), ...(only === "" ? [] : [["only", only]])]);

const numberOf = (value: unknown): number | null => (typeof value === "number" ? value : null);

/** What a person gives the first time heroes talk to them: the same building blocks as the rewards of something to try in a room. */
export function NpcGives({ id, project, actions }: FormProps) {
  const { data } = project.editing;
  const words = WORDS.things.npc;
  const gives = givesOf(data, id);
  const items = idsOf(data.items);
  const change = (next: readonly Reward[]) => actions.run(id, setGives(data, id, next), words.gives);
  const edit = (index: number, patch: Reward) => change(gives.map((reward, at) => (at === index ? { ...reward, ...patch } : reward)));
  const names = (reward: Reward) => (typeof reward.do === "string" && reward.do in words.kinds ? words.kinds[reward.do as Kind] : String(reward.do));
  const rows = gives.map((reward, index) => ({
    id: String(reward.do),
    name: names(reward),
    field: (
      <div className="numbers">
        {reward.do === "loot" && (
          <>
            <SelectField label={words.item} data-key={`${index}.item`} value={typeof reward.item === "string" ? reward.item : ""} options={items.map((item) => ({ value: item, label: actions.nameOf(item, "items") }))} onChange={(item) => void edit(index, { item })} />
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
          options={[{ value: "", label: words.everyone }, ...ONLY.map((value) => ({ value, label: words[value] }))]}
          onChange={(only) => void change(gives.map((one, at) => (at === index ? withOnly(one, only) : one)))}
        />
      </div>
    ),
  }));
  return (
    <FieldGroup label={words.gives} info={words.givesInfo}>
      {gives.length === 0 && <p className="hint">{words.noGives}</p>}
      <RemovableList items={rows} removeLabel={words.removeGive} onRemove={(_, index) => void change(gives.filter((__, at) => at !== index))} />
      <SelectField
        label={words.addGive}
        isLabelHidden
        data-key="give"
        value=""
        options={[{ value: "", label: words.addGive }, ...KINDS.filter((kind) => kind !== "loot" || items.length > 0).map((kind) => ({ value: kind, label: words.kinds[kind] }))]}
        onChange={(kind) => kind && void change([...gives, FIRST(kind as Kind, items[0])])}
      />
    </FieldGroup>
  );
}
