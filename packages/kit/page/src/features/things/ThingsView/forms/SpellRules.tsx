import { FieldGroup, SelectField, Switch, InfoTip } from "@/shared/components";
import { DiceField } from "@/features/things/components/DiceField";
import { WORDS } from "@/lang";
import { dataEdit, dealtTypesIn, thingAt } from "@/shared/lib";
import type { FormProps } from "@/features/things/ThingsView/types";
import { optionsOf } from "@/features/things/ThingsView/utils";

const CANTRIPS = ["no", "die", "hits"] as const;
const AFTER_HITS = ["no", "melee", "any"] as const;
const ON_SAVES = ["half", "none"] as const;
/** What a new mark adds. */
const FIRST_MARK = { dice: "1d6" };
/** What goes only with concentration. */
const WITH_CONCENTRATION = ["repeats", "lingers", "marks"] as const;

/** How a spell grows, what it needs to stay up and when it is cast. */
export function SpellRules({ id, project, actions }: FormProps) {
  const { data } = project.editing;
  const words = WORDS.things.spell;
  const spell = thingAt(data, "spells", id);
  const { roll, power, heals, cantrip, addsStat, onSave, concentration, repeats, lingers, marks, afterHit } = spell;
  const saves = roll !== undefined && roll !== "attack" && roll !== "none";
  const set = (path: readonly string[], value: unknown, label: string) => void actions.set(id, path, value, label);
  const toggle = (path: readonly string[], isOn: boolean, label: string, info: string) => (
    <span className="field__head">
      <Switch label={label} data-key={path.join(".")} isOn={isOn} onChange={(next) => set(path, next || null, label)} />
      <InfoTip text={info} />
    </span>
  );
  const keepUp = (isOn: boolean) =>
    void actions.run(id, [dataEdit(data, "spells", [id, "concentration"], isOn || null), ...(isOn ? [] : WITH_CONCENTRATION.filter((key) => spell[key] !== undefined).map((key) => dataEdit(data, "spells", [id, key], null)))], words.concentration);

  return (
    <>
      <div className="numbers">
        <SelectField
          label={words.cantrip}
          info={words.cantripInfo}
          data-key="cantrip"
          value={cantrip === "hits" ? "hits" : cantrip ? "die" : "no"}
          options={CANTRIPS.map((value) => ({ value, label: words.cantrips[value] }))}
          onChange={(next) => set(["cantrip"], next === "hits" ? "hits" : next === "die" || null, words.cantrip)}
        />
        <SelectField
          label={words.afterHit}
          info={words.afterHitInfo}
          data-key="afterHit"
          value={afterHit ?? "no"}
          options={optionsOf(AFTER_HITS, afterHit, (value) => words.afterHits[value as keyof typeof words.afterHits] ?? value)}
          onChange={(next) => set(["afterHit"], next === "no" ? null : next, words.afterHit)}
        />
        {(onSave !== undefined || (saves && power !== undefined)) && (
          <SelectField
            label={words.onSave}
            data-key="onSave"
            value={onSave ?? "half"}
            options={ON_SAVES.map((value) => ({ value, label: words.onSaves[value] }))}
            onChange={(next) => set(["onSave"], next === "none" ? next : null, words.onSave)}
          />
        )}
      </div>
      {(power !== undefined || heals !== undefined || addsStat !== undefined) && toggle(["addsStat"], addsStat === true, words.addsStat, words.addsStatInfo)}
      <span className="field__head">
        <Switch label={words.concentration} data-key="concentration" isOn={concentration === true} onChange={keepUp} />
        <InfoTip text={words.concentrationInfo} />
      </span>
      {concentration === true && (
        <FieldGroup label={words.whileUp}>
          {toggle(["repeats"], repeats === true, words.repeats, words.repeatsInfo)}
          {(lingers !== undefined || saves) && toggle(["lingers"], lingers === true, words.lingers, words.lingersInfo)}
          <span className="field__head">
            <Switch label={words.marks} data-key="marks" isOn={marks !== undefined} onChange={(next) => set(["marks"], next ? FIRST_MARK : null, words.marks)} />
            <InfoTip text={words.marksInfo} />
          </span>
          {marks && (
            <>
              <div className="numbers">
                <DiceField label={words.marksDice} data-key="marks.dice" isRequired value={marks.dice ?? ""} onCommit={(next) => next !== null && set(["marks", "dice"], next, words.marksDice)} />
                <SelectField
                  label={words.marksType}
                  data-key="marks.damageType"
                  value={marks.damageType ?? ""}
                  options={[{ value: "", label: words.marksHitType }, ...optionsOf(dealtTypesIn(data), marks.damageType, (type) => actions.nameOf(type, "damageTypes"))]}
                  onChange={(next) => set(["marks", "damageType"], next || null, words.marksType)}
                />
              </div>
              <Switch label={words.marksSpells} data-key="marks.spells" isOn={marks.spells === true} onChange={(next) => set(["marks", "spells"], next || null, words.marksSpells)} />
            </>
          )}
        </FieldGroup>
      )}
    </>
  );
}
