import { FieldGroup, SelectField } from "@/shared/components";
import { WORDS } from "@/lang";
import { checkLevelsOf, idsOf, setCheckLevel, type CheckLevel } from "@/shared/lib";
import type { FormProps } from "@/features/things/ThingsView/types";

type CheckLevelsProps = FormProps & { table: "classes" | "races" };

/** How good it is at each check of the game: none, proficient or expert. Nothing to choose in a game without checks. */
export function CheckLevels({ id, table, project, actions }: CheckLevelsProps) {
  const { data } = project.editing;
  const checks = idsOf(data.checks);
  if (checks.length === 0) return null;
  const words = WORDS.things.checkLevels;
  const levels = checkLevelsOf(data, table, id);
  const options = [
    { value: "none", label: words.none },
    { value: "proficient", label: words.proficient },
    { value: "expert", label: words.expert },
  ];
  return (
    <FieldGroup label={words.label} info={table === "classes" ? words.classInfo : words.raceInfo}>
      <div className="numbers">
        {checks.map((check) => (
          <SelectField
            key={check}
            label={actions.nameOf(check, "checks")}
            data-key={`checks.${check}`}
            value={levels[check] ?? "none"}
            options={options}
            onChange={(level) => void actions.run(id, [setCheckLevel(data, table, id, check, level as CheckLevel | "none")], words.label)}
          />
        ))}
      </div>
    </FieldGroup>
  );
}
