import { FieldGroup } from "@/shared/components";
import { WORDS } from "@/lang";
import { idsOf, learnersOf, maxLevelOf, setLearner } from "@/shared/lib";
import type { FormProps } from "@/features/things/ThingsView/types";
import { NumberedLinks } from "./NumberedLinks";

type LearnedProps = FormProps & { table: "skills" | "spells" };

/** The classes that learn a skill or spell, each with the level it does, and a menu to add one. */
export function LearnedBy({ id, table, project, actions }: LearnedProps) {
  const { data } = project.editing;
  const words = WORDS.things.learned;
  const rows = learnersOf(data, table, id);
  return (
    <FieldGroup label={words.label} info={table === "spells" ? words.spellsInfo : words.skillsInfo}>
      {rows.length === 0 && <p className="hint">{table === "spells" ? words.noneCast : words.noneHave}</p>}
      <NumberedLinks
        table="classes"
        rows={rows}
        addable={idsOf(data.classes).filter((cls) => !rows.some(([one]) => one === cls))}
        min={1}
        max={maxLevelOf(data)}
        dataKey="classes"
        words={{ add: words.add, head: words.head, numberOf: words.levelOf, remove: words.remove }}
        project={project}
        actions={actions}
        onSet={(cls, level) => void actions.run(id, [setLearner(data, table, id, cls, level)], words.label)}
      />
    </FieldGroup>
  );
}
