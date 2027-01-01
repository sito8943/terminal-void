import { AutocompleteField, FieldGroup } from "@/shared/components";
import { WORDS } from "@/lang";
import { idsOf, setSkills, skillsOf, thingAt } from "@/shared/lib";
import type { FormProps } from "@/features/things/ThingsView/types";
import { ThingLinks } from "./UsedBy";

/** What an enemy can do besides attacking, as cards in its order. Each skill has its own form. */
export function EnemySkills({ id, project, actions }: FormProps) {
  const { data } = project.editing;
  const words = WORDS.things.enemy;
  const costs: Readonly<Record<string, string>> = WORDS.things.skill.costs;
  const skills = skillsOf(data, id);
  const nameOf = (skill: string) => actions.nameOf(skill, "skills");
  const change = (next: readonly string[]) => void actions.run(id, setSkills(data, id, next), words.skills);
  const others = idsOf(data.skills).filter((skill) => !skills.includes(skill));
  const costOf = (skill: string) => {
    const { cost } = thingAt(data, "skills", skill);
    return cost === undefined ? undefined : costs[cost];
  };
  return (
    <FieldGroup label={words.skills} info={words.skillsHint}>
      <ThingLinks groups={[{ label: "", table: "skills", ids: skills, detailOf: costOf }]} project={project} actions={actions} removeLabel={words.unlearn} onRemove={(skill) => change(skills.filter((one) => one !== skill))} />
      {others.length > 0 && (
        <AutocompleteField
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
