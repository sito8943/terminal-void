import { FieldGroup, NumberField, SelectField } from "@/shared/components";
import { DiceField } from "@/features/things/components/DiceField";
import { WORDS } from "@/lang";
import { ExtraDamage } from "./ExtraDamage";
import { dealtTypesIn, castersOf, dataEdit, learnersOf, percentOf, savesIn, setSummon, shareOf, summonedBy, thingAt } from "@/shared/lib";
import { NumberIn, SwitchIn } from "@/features/things/ThingsView/fields";
import type { PartProps } from "@/features/things/ThingsView/types";
import { CalledEnemies } from "./CalledEnemies";
import { LearnedBy } from "./LearnedBy";
import { SpellRules } from "./SpellRules";
import { ThingLinks } from "./UsedBy";
import { conditionOptions, optionsOf, partShown, saveName } from "@/features/things/ThingsView/utils";

const TARGETS = ["enemy", "enemies", "self"] as const;

/** A spell: who learns it, what it costs and how it hits. */
export function SpellForm({ part, ...props }: PartProps) {
  const { id, project, actions } = props;
  const shows = partShown(part);
  const { data } = project.editing;
  const words = WORDS.things.spell;
  const dmg = WORDS.things.damageType;
  const { roll, target, power, heals, drain, shield, condition = thingAt(data, "spells", id).status, damageType, extraDamage } = thingAt(data, "spells", id);
  const casters = castersOf(data, id);
  const called = summonedBy(data, id);
  const aims = target !== "self";
  return (
    <>
      {shows("overview") && (
        <>
          <div className="numbers">
            <NumberIn {...props} path={["cost"]} label={words.cost} hint={words.costHint} min={0} max={99} />
            <NumberIn {...props} path={["hp"]} label={words.hp} hint={words.hpHint} min={1} max={999} isOptional />
          </div>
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
            {(!aims || heals !== undefined) && <DiceField label={words.heals} data-key="heals" value={heals ?? ""} onCommit={(dice) => actions.set(id, ["heals"], dice || null, words.heals)} />}
            {(power !== undefined || damageType !== undefined) && (
              <SelectField label={dmg.label} hint={dmg.spellHint} data-key="damageType" value={damageType ?? ""} options={[{ value: "", label: dmg.none }, ...optionsOf(dealtTypesIn(data), damageType, (one) => actions.nameOf(one, "damageTypes"))]} onChange={(next) => void actions.set(id, ["damageType"], next || null, dmg.label)} />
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
          {(power !== undefined || extraDamage !== undefined) && <ExtraDamage data={data} parts={extraDamage} nameOf={(type) => actions.nameOf(type, "damageTypes")} foeName={(type) => actions.nameOf(type, "enemyTypes")} dataKey="extraDamage" onChange={(next) => void actions.set(id, ["extraDamage"], next, dmg.extra)} />}
          <FieldGroup label={words.special}>
            <div className="numbers">
              <SwitchIn {...props} path={["bonusAction"]} label={words.bonusAction} hint={words.bonusActionHint} />
              <SwitchIn {...props} path={["reaction"]} label={words.reaction} hint={words.reactionHint} />
              {(condition !== undefined || (roll !== undefined && roll !== "none" && (roll !== "attack" || power !== undefined))) && (
                <SelectField
                  label={words.condition}
                  hint={words.conditionHint}
                  data-key="condition"
                  value={condition ?? ""}
                  options={[{ value: "", label: words.noCondition }, ...conditionOptions(data, actions.nameOf)]}
                  // The old "status" goes: "condition" says it now.
                  onChange={(next) => void actions.run(id, [dataEdit(data, "spells", [id, "condition"], next || null), ...(thingAt(data, "spells", id).status === undefined ? [] : [dataEdit(data, "spells", [id, "status"], null)])], words.condition)}
                />
              )}
            </div>
            <SpellRules {...props} />
          </FieldGroup>
        </>
      )}
      {shows("classes") && <LearnedBy {...props} table="spells" />}
      {shows("enemies") && learnersOf(data, "spells", id).length === 0 && (
          <FieldGroup label={words.calls} info={words.callsHint}>
            <CalledEnemies called={called} dataKey="summon" project={project} actions={actions} onChange={(next) => void actions.run(id, setSummon(data, id, next), words.calls)} />
          </FieldGroup>
      )}
      {shows("enemies") && (
        <FieldGroup label={words.casters}>
          {casters.length === 0 && <p className="hint">{words.noCasters}</p>}
          <ThingLinks groups={[{ label: "", table: "enemies", ids: casters }]} project={project} actions={actions} />
        </FieldGroup>
      )}
    </>
  );
}
