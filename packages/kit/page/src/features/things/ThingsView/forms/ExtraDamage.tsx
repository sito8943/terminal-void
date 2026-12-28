import { FieldGroup, RemovableList, SelectField } from "@/shared/components";
import { DiceField } from "@/features/things/components/DiceField";
import { WORDS } from "@/lang";
import { dealtTypesIn, type DamagePartData, type GameTables } from "@/shared/lib";

interface ExtraDamageProps {
  data: GameTables;
  parts: readonly DamagePartData[] | undefined;
  nameOf: (type: string) => string;
  /** Where it is, for the fields' keys ("extraDamage", "attack.or.1.extraDamage"). */
  dataKey: string;
  /** The new list; null when it is empty. */
  onChange: (next: readonly DamagePartData[] | null) => void;
}

/** The damage of other types that comes on top of a hit: each part with its dice; another type adds one. */
export function ExtraDamage({ data, parts = [], nameOf, dataKey, onChange }: ExtraDamageProps) {
  const words = WORDS.things.damageType;
  const types = dealtTypesIn(data);
  if (types.length === 0 && parts.length === 0) return null;
  const set = (next: readonly DamagePartData[]) => onChange(next.length > 0 ? next : null);
  const others = types.filter((type) => !parts.some(({ damageType }) => damageType === type));
  return (
    <FieldGroup label={words.extra}>
      <p className="hint">{words.extraHint}</p>
      <RemovableList
        items={parts.map((part, index) => ({
          id: part.damageType,
          name: nameOf(part.damageType),
          field: (
            <DiceField
              label={words.extraDice(nameOf(part.damageType))}
              isLabelHidden
              isRequired
              data-key={`${dataKey}.${index}.damage`}
              value={part.damage}
              onCommit={(dice) => dice !== null && set(parts.map((one, i) => (i === index ? { ...one, damage: dice } : one)))}
            />
          ),
        }))}
        removeLabel={words.extraRemove}
        onRemove={(_, index) => set(parts.filter((__, i) => i !== index))}
      />
      {others.length > 0 && (
        <SelectField
          label={words.extraAdd}
          isLabelHidden
          data-key={dataKey}
          value=""
          options={[{ value: "", label: words.extraAdd }, ...others.map((type) => ({ value: type, label: nameOf(type) }))]}
          onChange={(type) => type && set([...parts, { damage: "1d4", damageType: type }])}
        />
      )}
    </FieldGroup>
  );
}
