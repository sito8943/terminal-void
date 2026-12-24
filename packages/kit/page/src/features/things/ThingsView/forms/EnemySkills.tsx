import { FieldGroup, Link, RemovableList, SelectField } from "@/shared/components";
import { WORDS } from "@/lang";
import { addressOf, idsOf, setSkills, skillsOf } from "@/shared/lib";
import type { FormProps } from "@/features/things/ThingsView/types";

/** What an enemy can do besides attacking. Each skill has its own form. */
export function EnemySkills({ id, project, actions }: FormProps) {
  const { data } = project.editing;
  const words = WORDS.things.enemy;
  const skills = skillsOf(data, id);
  const nameOf = (skill: string) => actions.nameOf(skill, "enemySkills");
  const change = (next: readonly string[]) => void actions.run(id, setSkills(data, id, next), words.skills);
  const items = skills.map((skill) => ({
    id: skill,
    name: nameOf(skill),
    field: (
      <Link className="link" href={addressOf("enemySkills", skill)} aria-label={words.changeWhat(nameOf(skill))}>
        {words.change}
      </Link>
    ),
  }));
  const others = idsOf(data.enemySkills).filter((skill) => !skills.includes(skill));
  return (
    <FieldGroup label={words.skills}>
      <p className="hint">{words.skillsHint}</p>
      <RemovableList items={items} removeLabel={words.unlearn} onRemove={(skill) => change(skills.filter((one) => one !== skill))} />
      {others.length > 0 && (
        <SelectField
          label={words.learn}
          isLabelHidden
          data-key="skill"
          value=""
          options={[{ value: "", label: words.learn }, ...others.map((skill) => ({ value: skill, label: nameOf(skill) }))]}
          onChange={(skill) => skill && change([...skills, skill])}
        />
      )}
    </FieldGroup>
  );
}
