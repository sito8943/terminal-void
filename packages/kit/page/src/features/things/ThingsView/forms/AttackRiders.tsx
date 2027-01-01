import { AutocompleteField, NumberField, Switch } from "@/shared/components";
import { WORDS } from "@/lang";
import { savesIn, type AttackRiders as Riders, type GameTables, type OnHitData } from "@/shared/lib";
import { conditionOptions, saveName } from "@/features/things/ThingsView/utils";
import { ExtraDamage } from "./ExtraDamage";
/** A new on-hit starts as the wolf's Bite. */
const FIRST_HIT = { save: "str", dc: 11 };

interface AttackRidersProps {
  data: GameTables;
  nameOf: (id: string, table?: string) => string;
  attack: Riders;
  /** Where its fields are, for the checker's notes: "attack" or "attack.or.0". */
  dataKey: string;
  /** `undefined` takes the field out. */
  onChange: (change: Riders) => Promise<unknown>;
}

/** Whether an attack is from afar, the condition its hits may leave (the wolf's Bite: prone, unless a STR save reaches 11), and its extra damage. */
export function AttackRiders({ data, nameOf, attack, dataKey, onChange }: AttackRidersProps) {
  const words = WORDS.things.enemy;
  const { onHit } = attack;
  const saves = savesIn(data);
  const setHit = (change: OnHitData) => onChange({ onHit: { ...onHit, ...change } });
  return (
    <>
    <div className="attack__fields">
        <Switch label={words.ranged} data-key={`${dataKey}.ranged`} isOn={attack.ranged === true} onChange={(next) => void onChange({ ranged: next || undefined })} />
        <AutocompleteField
          label={words.onHit}
          info={words.onHitInfo}
          data-key={`${dataKey}.onHit.condition`}
          value={onHit?.condition ?? ""}
          options={[{ value: "", label: words.noCondition }, ...conditionOptions(data, nameOf)]}
          onChange={(next) => void onChange({ onHit: next ? { ...FIRST_HIT, ...onHit, condition: next } : undefined })}
        />
        {onHit && (
          <>
            <AutocompleteField label={words.onHitSave} data-key={`${dataKey}.onHit.save`} value={onHit.save ?? ""} options={saves.map((save) => ({ value: save, label: saveName(data, save, nameOf) }))} onChange={(save) => void setHit({ save })} />
            <NumberField
              label={words.onHitDc}
              info={words.onHitDcInfo}
              data-key={`${dataKey}.onHit.dc`}
              value={onHit.dc ?? null}
              min={1}
              max={30}
              isRequired
              invalidText={WORDS.number(1, 30)}
              onCommit={(dc) => {
                if (dc !== null) void setHit({ dc });
              }}
            />
          </>
        )}
    </div>
    <ExtraDamage data={data} parts={attack.extraDamage} nameOf={(type) => nameOf(type, "damageTypes")} dataKey={`${dataKey}.extraDamage`} onChange={(next) => void onChange({ extraDamage: next ?? undefined })} />
    </>
  );
}
