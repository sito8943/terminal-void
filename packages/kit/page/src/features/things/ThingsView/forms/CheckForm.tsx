import { AutocompleteField, NumberField } from "@/shared/components";
import { WORDS } from "@/lang";
import { CHECK_TARGET, checkLevelsOf, idsOf, otherChecks, thingAt } from "@/shared/lib";
import type { FormProps } from "@/features/things/ThingsView/types";
import { optionsOf } from "@/features/things/ThingsView/utils";
import { UsedBy } from "./UsedBy";

/** A d20 check: the number to reach, the stat that goes on the roll and the check the enemies roll against it. */
export function CheckForm({ id, project, actions }: FormProps) {
  const { data } = project.editing;
  const words = WORDS.things.check;
  const { target, stat, opposedBy } = thingAt(data, "checks", id);
  const stats = idsOf(data.stats);
  const others = otherChecks(data, id);
  const classes = idsOf(data.classes).filter((one) => id in checkLevelsOf(data, "classes", one));
  const races = idsOf(data.races).filter((one) => id in checkLevelsOf(data, "races", one));
  const enemies = idsOf(data.enemies).filter((one) => typeof thingAt(data, "enemies", one).checks?.[id] === "number");
  return (
    <>
      <NumberField
        label={words.target}
        info={words.targetInfo}
        data-key="target"
        value={typeof target === "number" ? target : null}
        min={CHECK_TARGET.min}
        max={CHECK_TARGET.max}
        invalidText={WORDS.number(CHECK_TARGET.min, CHECK_TARGET.max)}
        onCommit={(next) => actions.set(id, ["target"], next, words.target)}
      />
      <AutocompleteField
        label={words.stat}
        info={words.statInfo}
        data-key="stat"
        value={stat ?? ""}
        options={[{ value: "", label: words.statNone }, ...optionsOf(stats, stat, (one) => actions.nameOf(one, "stats"))]}
        onChange={(next) => void actions.set(id, ["stat"], next || null, words.stat)}
      />
      <AutocompleteField
        label={words.opposedBy}
        info={words.opposedByInfo}
        data-key="opposedBy"
        value={opposedBy ?? ""}
        options={[{ value: "", label: words.opposedNone }, ...optionsOf(others, opposedBy, (one) => actions.nameOf(one, "checks"))]}
        onChange={(next) => void actions.set(id, ["opposedBy"], next || null, words.opposedBy)}
      />
      <UsedBy
        project={project}
        actions={actions}
        groups={[
          { label: words.classes, table: "classes", ids: classes },
          { label: words.races, table: "races", ids: races },
          { label: words.enemies, table: "enemies", ids: enemies },
        ]}
      />
    </>
  );
}
