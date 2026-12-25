import { FieldGroup, SelectField } from "@/shared/components";
import { WORDS } from "@/lang";
import { dataEdit, idsOf, thingAt } from "@/shared/lib";
import { NumberIn } from "@/features/things/ThingsView/fields";
import type { FormProps } from "@/features/things/ThingsView/types";
import { ThingLinks } from "./UsedBy";

type MovesProps = FormProps & { table: "skills" | "spells" };

const levelOf = (row: { level?: unknown }): number => (typeof row.level === "number" ? row.level : 1);

/** The skills or the spells a class learns, as cards with the level of each, and a way to give it one that no class has yet. */
export function ClassMoves(props: MovesProps) {
  const { id, table, project, actions } = props;
  const { data } = project.editing;
  const words = WORDS.things.class;
  const one = (move: string) => thingAt(data, table, move);
  const learned = idsOf(data[table])
    .filter((move) => one(move).class === id)
    .toSorted((a, b) => levelOf(one(a)) - levelOf(one(b)));
  const free = idsOf(data[table]).filter((move) => one(move).class === undefined);
  const isSpells = table === "spells";
  const add = (move: string) =>
    move && void actions.run(move, [dataEdit(data, table, [move, "class"], id), dataEdit(data, table, [move, "level"], levelOf(one(move)))], isSpells ? words.addSpell : words.addSkill);
  return (
    <FieldGroup label={isSpells ? words.spells : words.skills} info={isSpells ? words.spellsInfo : words.skillsInfo}>
      {learned.length === 0 && <p className="hint">{isSpells ? words.noSpells : words.noSkills}</p>}
      <ThingLinks groups={[{ label: "", table, ids: learned, detailOf: (move) => words.learnsAt(levelOf(one(move))) }]} project={project} actions={actions} />
      {free.length > 0 && (
        <SelectField
          label={isSpells ? words.addSpell : words.addSkill}
          isLabelHidden
          data-key={`${table}.add`}
          value=""
          options={[{ value: "", label: isSpells ? words.addSpell : words.addSkill }, ...free.map((move) => ({ value: move, label: actions.nameOf(move, table) }))]}
          onChange={add}
        />
      )}
      {isSpells && learned.length > 0 && <NumberIn id={id} project={project} actions={actions} path={["mpPerLevel"]} label={words.mpPerLevel} isOptional />}
    </FieldGroup>
  );
}
