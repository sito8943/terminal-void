import { FieldGroup } from "@/shared/components";
import { WORDS } from "@/lang";
import { idsOf, learnedBy, learnersOf, maxLevelOf, setLearner } from "@/shared/lib";
import { NumberIn } from "@/features/things/ThingsView/fields";
import type { FormProps } from "@/features/things/ThingsView/types";
import { NumberedLinks } from "./NumberedLinks";

type MovesProps = FormProps & { table: "skills" | "spells" };

/** The skills or the spells a class learns, each with its level, and a menu to give it any other (other classes keep theirs). */
export function ClassMoves({ id, table, project, actions }: MovesProps) {
  const { data } = project.editing;
  const words = WORDS.things.class;
  const learned = learnedBy(data, table, id);
  const levelOf = (move: string) => learnersOf(data, table, move).find(([cls]) => cls === id)?.[1] ?? 1;
  const isSpells = table === "spells";
  const label = isSpells ? words.spells : words.skills;
  return (
    <FieldGroup label={label} info={isSpells ? words.spellsInfo : words.skillsInfo}>
      {learned.length === 0 && <p className="hint">{isSpells ? words.noSpells : words.noSkills}</p>}
      <NumberedLinks
        table={table}
        rows={learned.map((move) => [move, levelOf(move)] as const)}
        addable={idsOf(data[table]).filter((move) => !learned.includes(move))}
        min={1}
        max={maxLevelOf(data)}
        dataKey={table}
        words={{ add: isSpells ? words.addSpell : words.addSkill, head: WORDS.things.learned.head, numberOf: WORDS.things.learned.levelOf, remove: WORDS.things.learned.remove }}
        project={project}
        actions={actions}
        onSet={(move, level) => void actions.run(move, [setLearner(data, table, move, id, level)], label)}
      />
      {isSpells && learned.length > 0 && <NumberIn id={id} project={project} actions={actions} path={["mpPerLevel"]} label={words.mpPerLevel} isOptional />}
    </FieldGroup>
  );
}
