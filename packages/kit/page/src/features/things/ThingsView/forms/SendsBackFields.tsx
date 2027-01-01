import { AutocompleteField, FieldGroup, InfoTip, Switch } from "@/shared/components";
import { DiceField } from "@/features/things/components/DiceField";
import { WORDS } from "@/lang";
import { firstSendsBack, maxLevelOf, poolsFor, withField, type BlockData, type SendsBackData } from "@/shared/lib";
import type { FormProps } from "@/features/things/ThingsView/types";
import { optionsOf, saveName } from "@/features/things/ThingsView/utils";
import { LevelRows } from "./LevelRows";

const FIRST_LEVEL_UP = 5;

interface SendsBackFieldsProps extends FormProps {
  block: BlockData;
  dataKey: string;
  stats: readonly string[];
  onChange: (next: SendsBackData | null) => void;
}

/** What happens when a reduced hit has nothing left: it goes back to its attacker, or not. */
export function SendsBackFields({ id, block: { sendsBack }, dataKey, project, actions, stats, onChange }: SendsBackFieldsProps) {
  const words = WORDS.things.skill.fields;
  const { data } = project.editing;
  const set = (name: keyof SendsBackData) => (value: unknown) => sendsBack && onChange(withField(sendsBack, name, value));
  const nothing = { value: "", label: words.noStat };
  const stat = (name: "stat" | "save" | "dcStat", label: string, isRequired: boolean, info?: string) => (
    <AutocompleteField
      label={label}
      info={info}
      data-key={`${dataKey}.${name}`}
      value={sendsBack?.[name] ?? ""}
      options={[...(isRequired ? [] : [nothing]), ...optionsOf(stats, sendsBack?.[name], (one) => saveName(data, one, actions.nameOf))]}
      onChange={set(name)}
    />
  );
  const most = maxLevelOf(data);
  return (
    <div className="effect__saves">
      <span className="field__head">
        <Switch label={words.sendsBack} data-key={dataKey} isOn={sendsBack !== undefined} onChange={(isOn) => onChange(isOn ? firstSendsBack(stats) : null)} />
        <InfoTip text={words.sendsBackInfo} />
      </span>
      {sendsBack && (
        <FieldGroup label={words.whenSentBack}>
          <div className="numbers">
            <DiceField label={words.dice} data-key={`${dataKey}.dice`} isRequired value={sendsBack.dice ?? ""} onCommit={(next) => next !== null && set("dice")(next)} />
            {stat("stat", words.healStat, false)}
            {stat("save", words.backSave, true)}
            {stat("dcStat", words.backDc, true, words.backDcInfo)}
            <AutocompleteField
              label={words.backSpends}
              info={words.backSpendsInfo}
              data-key={`${dataKey}.spends`}
              value={sendsBack.spends ?? ""}
              options={[nothing, ...optionsOf(poolsFor(data, id), sendsBack.spends, (skill) => actions.nameOf(skill, "skills"))]}
              onChange={set("spends")}
            />
          </div>
          <LevelRows
            label={words.byLevel}
            info={words.byLevelInfo}
            head={words.dice}
            table={sendsBack.byLevel}
            maxLevel={most}
            first={{ level: Math.min(FIRST_LEVEL_UP, most), value: sendsBack.dice ?? "2d6" }}
            dataKey={`${dataKey}.byLevel`}
            field={(value, level, change) => <DiceField label={words.dice} isLabelHidden isRequired data-key={`${dataKey}.byLevel.${level}`} value={value} onCommit={(next) => next !== null && change(next)} />}
            onChange={set("byLevel")}
          />
        </FieldGroup>
      )}
    </div>
  );
}
