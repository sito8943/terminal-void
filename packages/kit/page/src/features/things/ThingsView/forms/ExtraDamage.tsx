import { AutocompleteField, FieldGroup, InfoTip, RemovableList, Switch } from "@/shared/components";
import { DiceField } from "@/features/things/components/DiceField";
import { WORDS } from "@/lang";
import { dealtTypesIn, idsOf, type DamagePartData, type GameTables } from "@/shared/lib";
import { PickSwitches } from "./PickSwitches";

interface ExtraDamageProps {
  data: GameTables;
  parts: readonly DamagePartData[] | undefined;
  nameOf: (type: string) => string;
  /** The name of a type of enemy; without it, nothing is asked about them (an enemy's attack always goes at the hero). */
  foeName?: (type: string) => string;
  /** Where it is, for the fields' keys ("extraDamage", "attack.or.1.extraDamage"). */
  dataKey: string;
  /** The new list; null when it is empty. */
  onChange: (next: readonly DamagePartData[] | null) => void;
}

/** The damage of other types that comes on top of a hit: each part with its dice; another type adds one. */
export function ExtraDamage({ data, parts = [], nameOf, foeName, dataKey, onChange }: ExtraDamageProps) {
  const words = WORDS.things.damageType;
  const types = dealtTypesIn(data);
  if (types.length === 0 && parts.length === 0) return null;
  const set = (next: readonly DamagePartData[]) => onChange(next.length > 0 ? next : null);
  const change = (index: number, next: DamagePartData) => set(parts.map((one, i) => (i === index ? next : one)));
  const foes = idsOf(data.enemyTypes);
  const [firstFoe] = foes;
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
              onCommit={(dice) => dice !== null && change(index, { ...part, damage: dice })}
            />
          ),
        }))}
        removeLabel={words.extraRemove}
        onRemove={(_, index) => set(parts.filter((__, i) => i !== index))}
      />
      {foeName &&
        firstFoe !== undefined &&
        parts.map(({ against, ...part }, index) => (
          <div key={part.damageType}>
            <span className="field__head">
              <Switch label={words.against(nameOf(part.damageType))} data-key={`${dataKey}.${index}.against`} isOn={against !== undefined} onChange={(isOn) => change(index, isOn ? { ...part, against: [firstFoe] } : part)} />
              <InfoTip text={words.againstInfo} />
            </span>
            {against && (
              <PickSwitches
                label={words.againstTypes}
                options={foes.map((foe) => ({ value: foe, label: foeName(foe) }))}
                picked={against}
                dataKey={`${dataKey}.${index}.against`}
                onChange={(next) => change(index, next.length > 0 ? { ...part, against: next } : part)}
              />
            )}
          </div>
        ))}
      {others.length > 0 && (
        <AutocompleteField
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
