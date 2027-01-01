import { AutocompleteField, FieldGroup, NumberField, RemovableList } from "@/shared/components";
import { WORDS } from "@/lang";
import { dropsOf, idsOf, setDrops, shareOf, percentOf, type DropData } from "@/shared/lib";
import type { FormProps } from "@/features/things/ThingsView/types";

const FIRST_CHANCE = 0.1;

/** What an enemy may leave when it falls, each one with its chance. */
export function EnemyDrops({ id, project, actions }: FormProps) {
  const { data } = project.editing;
  const words = WORDS.things.enemy;
  const drops = dropsOf(data, id);
  const nameOf = (item: string) => actions.nameOf(item, "items");
  const change = (next: readonly DropData[]) => actions.run(id, setDrops(data, id, next), words.drops);
  const items = drops.map(({ item, chance }, index) => ({
    id: item,
    name: nameOf(item),
    field: (
      <span className="chance">
        <NumberField
          label={words.chance(nameOf(item))}
          isLabelHidden
          data-key={`chance.${item}`}
          value={typeof chance === "number" ? percentOf(chance) : null}
          min={0.01}
          max={100}
          isDecimal
          isRequired
          invalidText={WORDS.percent}
          onCommit={(percent) => change(drops.map((drop, i) => (i === index && percent !== null ? { ...drop, chance: shareOf(percent) } : drop)))}
        />
        %
      </span>
    ),
  }));
  return (
    <FieldGroup label={words.drops}>
      <p className="hint">{words.dropsHint}</p>
      <RemovableList items={items} removeLabel={words.undrop} onRemove={(_, index) => void change(drops.filter((__, i) => i !== index))} />
      <AutocompleteField
        label={words.drop}
        isLabelHidden
        data-key="drop"
        value=""
        options={[{ value: "", label: words.drop }, ...idsOf(data.items).map((item) => ({ value: item, label: nameOf(item) }))]}
        onChange={(item) => item && void change([...drops, { item, chance: FIRST_CHANCE }])}
      />
    </FieldGroup>
  );
}
