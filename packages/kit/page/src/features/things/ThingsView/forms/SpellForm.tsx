import { FieldGroup, Link, NumberField, RemovableList, SelectField, Switch } from "@/shared/components";
import { DiceField } from "@/features/things/components/DiceField";
import { WORDS } from "@/lang";
import { addressOf, castersOf, dataEdit, idsOf, percentOf, savesIn, setSummon, shareOf, summonedBy, thingAt } from "@/shared/lib";
import { NumberIn, SwitchIn } from "@/features/things/ThingsView/fields";
import type { PartProps } from "@/features/things/ThingsView/types";
import { optionsOf, partShown, saveName } from "@/features/things/ThingsView/utils";

const TARGETS = ["enemy", "enemies", "self"] as const;

/** A spell: who learns it, what it costs and how it hits. */
export function SpellForm({ part, ...props }: PartProps) {
  const { id, project, actions } = props;
  const shows = partShown(part);
  const { data } = project.editing;
  const words = WORDS.things.spell;
  const dmg = WORDS.things.damageType;
  const { class: user, roll, target, power, drain, shield, status, damageType } = thingAt(data, "spells", id);
  const classOf = (one: string) => actions.nameOf(one, "classes");
  const casters = castersOf(data, id);
  const called = summonedBy(data, id);
  const enemyName = (enemy: string) => actions.nameOf(enemy, "enemies");
  const learn = (cls: string) => void actions.run(id, [dataEdit(data, "spells", [id, "class"], cls || null), ...(cls ? [dataEdit(data, "spells", [id, "level"], thingAt(data, "spells", id).level ?? 1)] : [dataEdit(data, "spells", [id, "level"], null)])], words.learns);
  const aims = target !== "self";
  return (
    <>
      {shows("overview") && (
        <>
          <div className="numbers">
            <SelectField label={words.learns} data-key="class" value={user ?? ""} options={[{ value: "", label: words.noClass }, ...optionsOf(idsOf(data.classes), user, classOf)]} onChange={learn} />
            {user !== undefined && <NumberIn {...props} path={["level"]} label={words.level} min={1} max={99} />}
            <NumberIn {...props} path={["cost"]} label={words.cost} hint={words.costHint} min={0} max={99} />
            <NumberIn {...props} path={["hp"]} label={words.hp} hint={words.hpHint} min={1} max={999} isOptional />
          </div>
          {user === undefined && <p className="hint">{words.nobody}</p>}
        </>
      )}
      {shows("effect") && (
        <>
          <div className="numbers">
            <SelectField label={words.target} data-key="target" value={target ?? ""} options={optionsOf(TARGETS, target, (one) => words.targets[one as keyof typeof words.targets] ?? one)} onChange={(next) => void actions.set(id, ["target"], next, words.target)} />
            <SelectField label={words.roll} data-key="roll" value={roll ?? ""} options={optionsOf(["attack", "none", ...savesIn(data)], roll, (one) => words.rolls[one] ?? words.saveRoll(saveName(data, one, actions.nameOf)))} onChange={(next) => void actions.set(id, ["roll"], next, words.roll)} />
          </div>
          <div className="numbers">
            <DiceField label={words.power} data-key="power" value={power ?? ""} onCommit={(dice) => actions.set(id, ["power"], dice || null, words.power)} />
            {(power !== undefined || damageType !== undefined) && (
              <SelectField label={dmg.label} hint={dmg.spellHint} data-key="damageType" value={damageType ?? ""} options={[{ value: "", label: dmg.none }, ...optionsOf(idsOf(data.damageTypes), damageType, (one) => actions.nameOf(one, "damageTypes"))]} onChange={(next) => void actions.set(id, ["damageType"], next || null, dmg.label)} />
            )}
            <NumberIn {...props} path={["hits"]} label={words.hits} hint={words.hitsHint} min={1} max={20} isOptional />
            {target === "enemies" && <NumberIn {...props} path={["maxTargets"]} label={words.maxTargets} hint={words.maxTargetsHint} min={1} max={20} isOptional />}
            {aims && power !== undefined && (
              <NumberField
                label={words.drain}
                data-key="drain"
                value={typeof drain === "number" ? percentOf(drain) : null}
                min={1}
                max={100}
                isRequired={false}
                invalidText={WORDS.number(1, 100)}
                onCommit={(percent) => actions.set(id, ["drain"], percent === null ? null : shareOf(percent), words.drain)}
              />
            )}
            {shield !== undefined && <NumberIn {...props} path={["shield", "ac"]} label={words.shield} hint={words.shieldHint} min={1} max={20} />}
          </div>
          <FieldGroup label={words.special}>
            <div className="numbers">
              <SwitchIn {...props} path={["cantrip"]} label={words.cantrip} hint={words.cantripHint} />
              <SwitchIn {...props} path={["reaction"]} label={words.reaction} hint={words.reactionHint} />
              {(status !== undefined || (roll !== undefined && roll !== "attack" && roll !== "none")) && (
                <div>
                  <Switch label={words.status} data-key="status" isOn={status === "asleep"} onChange={(next) => void actions.set(id, ["status"], next ? "asleep" : null, words.status)} />
                  <p className="hint">{words.statusHint}</p>
                </div>
              )}
            </div>
          </FieldGroup>
        </>
      )}
      {shows("enemies") && user === undefined && (
          <FieldGroup label={words.calls}>
            <p className="hint">{words.callsHint}</p>
            <RemovableList items={called.map((enemy) => ({ id: enemy, name: enemyName(enemy) }))} removeLabel={words.uncall} onRemove={(_, index) => void actions.run(id, setSummon(data, id, called.filter((__, i) => i !== index)), words.calls)} />
            <SelectField
              label={words.call}
              isLabelHidden
              data-key="call"
              value=""
              options={[{ value: "", label: words.call }, ...idsOf(data.enemies).map((enemy) => ({ value: enemy, label: enemyName(enemy) }))]}
              onChange={(enemy) => enemy && void actions.run(id, setSummon(data, id, [...called, enemy]), words.calls)}
            />
          </FieldGroup>
      )}
      {shows("enemies") && (
        <FieldGroup label={words.casters}>
          {casters.length === 0 && <p className="hint">{words.noCasters}</p>}
          {casters.map((enemy) => (
            <Link key={enemy} className="link" href={addressOf("enemies", enemy)}>
              {actions.nameOf(enemy, "enemies")}
            </Link>
          ))}
        </FieldGroup>
      )}
    </>
  );
}
