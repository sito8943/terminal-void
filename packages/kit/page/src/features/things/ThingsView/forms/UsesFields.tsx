import { AutocompleteField, InfoTip, NumberField, Switch } from "@/shared/components";
import { WORDS } from "@/lang";
import { dataEdit, poolsFor, savesIn, setSharedUses, thingAt, withUse } from "@/shared/lib";
import type { FormProps } from "@/features/things/ThingsView/types";
import { optionsOf, saveName } from "@/features/things/ThingsView/utils";

const MOST_USES = 999;
const MOST_PER_LEVEL = 99;

/** How many times a skill can be used: its own uses, fixed or growing, or another skill's. */
export function UsesFields({ id, project, actions }: FormProps) {
  const words = WORDS.things.skill;
  const { data } = project.editing;
  const { uses, sharesUses, spends } = thingAt(data, "skills", id);
  const growing = typeof uses === "object" ? uses : undefined;
  const pools = poolsFor(data, id);
  const set = (key: string, value: unknown, label: string) => void actions.set(id, [key], value, label);
  return (
    <>
      {sharesUses === undefined && (
        <div>
          <span className="field__head">
            <Switch label={words.growing} data-key="uses.growing" isOn={growing !== undefined} onChange={(isOn) => set("uses", isOn ? { perLevel: 1 } : 1, words.uses)} />
            <InfoTip text={words.growingInfo} />
          </span>
        </div>
      )}
      <div className="numbers">
        {(pools.length > 0 || sharesUses !== undefined) && (
          <AutocompleteField
            label={words.shares}
            info={words.sharesInfo}
            data-key="sharesUses"
            value={sharesUses ?? ""}
            options={[{ value: "", label: words.ownUses }, ...optionsOf(pools, sharesUses, (skill) => actions.nameOf(skill, "skills"))]}
            onChange={(next) => void actions.run(id, setSharedUses(data, id, next || null), words.shares)}
          />
        )}
        {sharesUses === undefined && !growing && (
          <NumberField label={words.uses} hint={words.usesHint} data-key="uses" value={typeof uses === "number" ? uses : null} min={1} max={MOST_USES} isRequired={false} invalidText={WORDS.number(1, MOST_USES)} onCommit={(next) => set("uses", next, words.uses)} />
        )}
        {sharesUses === undefined && growing && (
          <>
            <NumberField
              label={words.usesPerLevel}
              data-key="uses.perLevel"
              value={growing.perLevel ?? null}
              min={1}
              max={MOST_PER_LEVEL}
              isRequired={false}
              invalidText={WORDS.number(1, MOST_PER_LEVEL)}
              onCommit={(next) => void actions.run(id, [dataEdit(data, "skills", [id, "uses"], withUse(uses, "perLevel", next))], words.usesPerLevel)}
            />
            <AutocompleteField
              label={words.usesStat}
              data-key="uses.stat"
              value={growing.stat ?? ""}
              options={[{ value: "", label: words.noStat }, ...optionsOf(savesIn(data), growing.stat, (stat) => saveName(data, stat, actions.nameOf))]}
              onChange={(next) => void actions.run(id, [dataEdit(data, "skills", [id, "uses"], withUse(uses, "stat", next || null))], words.usesStat)}
            />
          </>
        )}
        {(uses !== undefined || sharesUses !== undefined || spends !== undefined) && (
          <NumberField label={words.spends} info={words.spendsInfo} data-key="spends" value={spends ?? null} min={1} max={MOST_PER_LEVEL} isRequired={false} invalidText={WORDS.number(1, MOST_PER_LEVEL)} onCommit={(next) => set("spends", next, words.spends)} />
        )}
      </div>
    </>
  );
}
