import { faTrash } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Button, IconButton } from "@sito/ui";
import { AutocompleteField, FieldGroup, GameText, NumberField, TextField } from "@/shared/components";
import { useDraft, type Commit } from "@/shared/components/core";
import { DiceField } from "@/features/things/components/DiceField";
import { WORDS } from "@/lang";
import { dealtTypesIn, attackIds, dataEdit, nameAttack, nameIn, rowAt, thingAt, type OtherAttack } from "@/shared/lib";
import { NumberIn } from "@/features/things/ThingsView/fields";
import type { FormProps } from "@/features/things/ThingsView/types";
import { optionsOf } from "@/features/things/ThingsView/utils";
import { AttackRiders } from "./AttackRiders";

const NAMES_LIST = "attack-names";

/** Fields set to nothing are taken out, not written as null. */
const withoutUndefined = (one: OtherAttack): OtherAttack => Object.fromEntries(Object.entries(one).filter(([, value]) => value !== undefined)) as OtherAttack;

interface NameProps {
  label: string;
  /** Its name in the language shown; empty when it has none. */
  value: string;
  dataKey: string;
  onCommit: Commit<string>;
}

/** The name of an attack, written in the language shown: the names other attacks have are offered. */
function AttackName({ label, value, dataKey, onCommit }: NameProps) {
  const { input } = useDraft({ text: value, read: (text) => text, onCommit });
  return <TextField label={label} hint={WORDS.things.enemy.attackNameHint} data-key={dataKey} list={NAMES_LIST} placeholder={WORDS.things.enemy.namePlaceholder} autoComplete="off" {...input} />;
}

/** What an enemy hits with: its attack, and the others it may make instead, each attack of its turn picking one at random. */
export function EnemyAttacks(props: FormProps) {
  const { id, project, actions } = props;
  const { data, texts, langs, lang } = project.editing;
  const words = WORDS.things.enemy;
  const attack = thingAt(data, "enemies", id).attack ?? {};
  const others = attack.or ?? [];
  const types = dealtTypesIn(data);
  const shown = (name?: string) => (name === undefined ? "" : nameIn(texts, lang, "attacks", name));
  // Shared by every attack with that name: only a named one has it.
  const hitLine = (name?: string) =>
    name !== undefined && (
      <FieldGroup label={words.hitLine}>
        <GameText row={rowAt(texts, ["content", "attacks", name, "used"])} placeholder={words.hitLineEmpty} />
      </FieldGroup>
    );
  const typeOptions = (current?: string) => [{ value: "", label: words.noAttackType }, ...optionsOf(types, current, (one) => actions.nameOf(one, "damageTypes"))];

  const setOthers = (next: readonly OtherAttack[], what: string) => actions.run(id, [dataEdit(data, "enemies", [id, "attack", "or"], next.length > 0 ? next : null)], what);
  const setOther = (index: number, change: OtherAttack, what: string) => setOthers(others.map((one, i) => (i === index ? { ...one, ...change } : one)), what);
  const rename = async (current: string | undefined, written: string, place: (name: string | null) => ReturnType<typeof dataEdit>) => {
    const { name, edits } = nameAttack(data, texts, langs, lang, current, written);
    await actions.run(id, [...edits, place(name)], words.attackName);
  };

  return (
    <FieldGroup label={words.attackList}>
      <p className="hint">{words.attackListHint}</p>
      <div className="numbers">
        <NumberIn {...props} path={["attack", "count"]} label={words.attacks} min={1} max={10} />
        <NumberIn {...props} path={["regenerates"]} label={words.regenerates} hint={words.regeneratesHint} min={0} isOptional />
      </div>
      <datalist id={NAMES_LIST}>
        {attackIds(texts).map((one) => (
          <option key={one} value={shown(one)} />
        ))}
      </datalist>
      <ol className="attacks">
        <li className="attack">
          <div className="attack__head">
            <strong>{shown(attack.name) || words.unnamed}</strong>
          </div>
          <div className="attack__fields">
            <AttackName label={words.attackName} value={shown(attack.name)} dataKey="attack.name" onCommit={(written) => rename(attack.name, written, (name) => dataEdit(data, "enemies", [id, "attack", "name"], name))} />
            <DiceField label={words.damage} data-key="attack.damage" isRequired value={attack.damage ?? ""} onCommit={(dice) => actions.set(id, ["attack", "damage"], dice, words.damage)} />
            <NumberIn {...props} path={["attack", "bonus"]} label={words.toHit} hint={words.toHitHint} />
            {(types.length > 0 || attack.damageType !== undefined) && (
              <AutocompleteField label={words.attackType} data-key="attack.damageType" value={attack.damageType ?? ""} options={typeOptions(attack.damageType)} onChange={(next) => void actions.set(id, ["attack", "damageType"], next || null, words.attackType)} />
            )}
          </div>
          {hitLine(attack.name)}
          <AttackRiders
            data={data}
            nameOf={actions.nameOf}
            attack={attack}
            dataKey="attack"
            onChange={(change) => actions.run(id, Object.entries(change).map(([key, value]) => dataEdit(data, "enemies", [id, "attack", key], value ?? null)), words.attack)}
          />
        </li>
        {others.map((one, index) => {
          const name = shown(one.name) || words.unnamed;
          return (
            <li key={index} className="attack">
              <div className="attack__head">
                <strong>{name}</strong>
                <IconButton size="sm" color="error" aria-label={words.removeAttack(name)} title={words.removeAttack(name)} icon={<FontAwesomeIcon icon={faTrash} />} onClick={() => void setOthers(others.filter((_, i) => i !== index), words.attackList)} />
              </div>
              <div className="attack__fields">
                <AttackName
                  label={words.attackName}
                  value={shown(one.name)}
                  dataKey={`attack.or.${index}.name`}
                  onCommit={(written) => rename(one.name, written, (next) => dataEdit(data, "enemies", [id, "attack", "or"], others.map((other, i) => (i === index ? withoutUndefined({ ...other, name: next ?? undefined }) : other))))}
                />
                <DiceField label={words.damage} data-key={`attack.or.${index}.damage`} isRequired value={one.damage ?? ""} onCommit={async (dice) => {
                    if (dice !== null) await setOther(index, { damage: dice }, words.damage);
                  }} />
                <NumberField
                  label={words.toHit}
                  hint={words.sameToHit(attack.bonus ?? 0)}
                  data-key={`attack.or.${index}.bonus`}
                  value={one.bonus ?? null}
                  min={-99}
                  invalidText={WORDS.number(-99, undefined)}
                  onCommit={(bonus) => setOthers(others.map((other, i) => (i === index ? withoutUndefined({ ...other, bonus: bonus ?? undefined }) : other)), words.toHit)}
                />
                {(types.length > 0 || one.damageType !== undefined) && (
                  <AutocompleteField
                    label={words.attackType}
                    data-key={`attack.or.${index}.damageType`}
                    value={one.damageType ?? ""}
                    options={typeOptions(one.damageType)}
                    onChange={(next) => void setOthers(others.map((other, i) => (i === index ? withoutUndefined({ ...other, damageType: next || undefined }) : other)), words.attackType)}
                  />
                )}
              </div>
              {hitLine(one.name)}
              <AttackRiders
                data={data}
                nameOf={actions.nameOf}
                attack={one}
                dataKey={`attack.or.${index}`}
                onChange={(change) => setOthers(others.map((other, i) => (i === index ? withoutUndefined({ ...other, ...change }) : other)), words.attack)}
              />
            </li>
          );
        })}
      </ol>
      <Button variant="outlined" onClick={() => void setOthers([...others, { damage: attack.damage ?? "1d6", ...(attack.damageType !== undefined && { damageType: attack.damageType }) }], words.attackList)}>
        {words.addAttack}
      </Button>
    </FieldGroup>
  );
}
