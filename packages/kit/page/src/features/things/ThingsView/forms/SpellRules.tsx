import { FieldGroup, InfoTip, SelectField, Switch } from "@/shared/components";
import { WORDS } from "@/lang";
import { endKeepingUp, thingAt } from "@/shared/lib";
import { SwitchIn } from "@/features/things/ThingsView/fields";
import type { FormProps } from "@/features/things/ThingsView/types";
import { optionsOf } from "@/features/things/ThingsView/utils";

const CANTRIPS = ["no", "die", "hits"] as const;
const AFTER_HITS = ["no", "melee", "any"] as const;

/** When a spell is cast, how it grows and what it needs to stay up. What it does is in its effects. */
export function SpellRules(props: FormProps) {
  const { id, project, actions } = props;
  const { data } = project.editing;
  const words = WORDS.things.spell;
  const { cantrip, concentration, repeats, afterHit } = thingAt(data, "spells", id);
  const set = (path: readonly string[], value: unknown, label: string) => void actions.set(id, path, value, label);

  return (
    <FieldGroup label={words.casting}>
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
      </div>
      <SwitchIn {...props} path={["bonusAction"]} label={words.bonusAction} hint={words.bonusActionHint} />
      <SwitchIn {...props} path={["reaction"]} label={words.reaction} hint={words.reactionHint} />
      <span className="field__head">
        <Switch label={words.concentration} data-key="concentration" isOn={concentration === true} onChange={(isOn) => (isOn ? set(["concentration"], true, words.concentration) : void actions.run(id, endKeepingUp(data, id), words.concentration))} />
        <InfoTip text={words.concentrationInfo} />
      </span>
      {(concentration === true || repeats !== undefined) && (
        <span className="field__head">
          <Switch label={words.repeats} data-key="repeats" isOn={repeats === true} onChange={(next) => set(["repeats"], next || null, words.repeats)} />
          <InfoTip text={words.repeatsInfo} />
        </span>
      )}
    </FieldGroup>
  );
}
