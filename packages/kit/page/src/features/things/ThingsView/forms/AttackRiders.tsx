import { NumberField, SelectField, Switch } from "@/shared/components";
import { WORDS } from "@/lang";
import { idsOf, savesIn, type AttackRiders as Riders, type GameTables, type OnHitData } from "@/shared/lib";
import { saveName } from "@/features/things/ThingsView/utils";

/** The D&D conditions the engine knows. */
const CONDITIONS = ["prone", "paralyzed"];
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

/** Whether an attack is from afar, and the condition its hits may leave (the wolf's Bite: prone, unless a STR save reaches 11). */
export function AttackRiders({ data, nameOf, attack, dataKey, onChange }: AttackRidersProps) {
  const words = WORDS.things.enemy;
  const { onHit } = attack;
  const saves = savesIn(data);
  const setHit = (change: OnHitData) => onChange({ onHit: { ...onHit, ...change } });
  const races = idsOf(data.races);
  const spares = onHit?.spares ?? [];
  const spare = (race: string, next: boolean) => {
    const all = [...spares.filter((one) => one !== race), ...(next ? [race] : [])];
    return setHit({ spares: all.length > 0 ? all : undefined });
  };
  return (
    <>
      <div className="attack__fields">
        <Switch label={words.ranged} data-key={`${dataKey}.ranged`} isOn={attack.ranged === true} onChange={(next) => void onChange({ ranged: next || undefined })} />
        <SelectField
          label={words.onHit}
          hint={words.onHitHint}
          data-key={`${dataKey}.onHit.condition`}
          value={onHit?.condition ?? ""}
          options={[{ value: "", label: words.noCondition }, ...CONDITIONS.map((one) => ({ value: one, label: words.conditions[one] ?? one }))]}
          onChange={(next) => void onChange({ onHit: next ? { ...FIRST_HIT, ...onHit, condition: next } : undefined })}
        />
        {onHit && (
          <>
            <SelectField label={words.onHitSave} data-key={`${dataKey}.onHit.save`} value={onHit.save ?? ""} options={saves.map((save) => ({ value: save, label: saveName(data, save, nameOf) }))} onChange={(save) => void setHit({ save })} />
            <NumberField
              label={words.onHitDc}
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
      {onHit && races.length > 0 && (
        <div className="attack__spares">
          <span className="hint">{words.spares}</span>
          {races.map((race) => (
            <Switch key={race} label={nameOf(race, "races")} data-key={`${dataKey}.onHit.spares.${race}`} isOn={spares.includes(race)} onChange={(next) => void spare(race, next)} />
          ))}
        </div>
      )}
    </>
  );
}
