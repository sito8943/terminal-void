import { FieldGroup, Switch } from "@/shared/components";
import { WORDS } from "@/lang";
import { dataEdit, idsOf, scoresOf, tableOf, thingAt, valueAt } from "@/shared/lib";
import type { FormProps } from "@/features/things/ThingsView/types";
import { ThingLinks } from "./UsedBy";

/** What a stat can go on, in data/rules.json's `statFor`. */
const ROLES = ["armor", "hp", "initiative"] as const;

/** What a stat does: what it goes on (AC, HP, initiative: one stat each, in data/rules.json), whose main stat it is, which races add to it, and the checks that use it. */
export function StatForm({ id, project, actions }: FormProps) {
  const words = WORDS.things.stat;
  const { data } = project.editing;
  const statFor = tableOf(valueAt(data.rules, ["statFor"]));
  const nameOf = (stat: unknown) => (typeof stat === "string" ? actions.nameOf(stat, "stats") : "");
  const classes = idsOf(data.classes).filter((one) => thingAt(data, "classes", one).mainStat === id);
  const races = idsOf(data.races).filter((one) => (scoresOf(data, "races", one)[id] ?? 0) !== 0);
  const checks = idsOf(data.checks).filter((check) => tableOf(tableOf(data.checks)[check]).stat === id);
  return (
    <FieldGroup label={words.does} info={words.doesInfo}>
      <div className="switches">
        {ROLES.map((role) => {
          const now = statFor[role];
          return (
            <div key={role}>
              <Switch
                label={words.roles[role]}
                data-key={`statFor.${role}`}
                isOn={now === id}
                onChange={(next) => void actions.run(id, [dataEdit(data, "rules", ["statFor", role], next ? id : null)], words.roles[role])}
              />
              <p className="hint">{now === id ? words.rolesHint[role] : typeof now === "string" ? words.from(nameOf(now)) : words.fromNone}</p>
            </div>
          );
        })}
      </div>
      <ThingLinks
        groups={[
          { label: words.mainOf, table: "classes", ids: classes },
          { label: words.racesAdd, table: "races", ids: races },
        ]}
        project={project}
        actions={actions}
      />
      {checks.length > 0 && <p className="hint">{words.checks(checks.map((check) => actions.nameOf(check, "checks")).join(", "))}</p>}
    </FieldGroup>
  );
}
