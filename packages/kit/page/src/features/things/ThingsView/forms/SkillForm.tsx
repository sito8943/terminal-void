import { FieldGroup, Link, NumberField, SelectField } from "@/shared/components";
import { WORDS } from "@/lang";
import { addressOf, dataEdit, enemiesWith, idsOf, listOf, percentOf, shareOf, SKILL_COSTS, tableOf, thingAt } from "@/shared/lib";
import { NumberIn } from "@/features/things/ThingsView/fields";
import type { PartProps } from "@/features/things/ThingsView/types";
import { optionsOf, partShown } from "@/features/things/ThingsView/utils";
import { SkillEffects } from "./SkillEffects";

const TARGETS = ["self", "enemy"] as const;

/** A skill of a class, of enemies or of both: who learns it, what it takes from the turn, what it does and who has it. */
export function SkillForm({ part, ...props }: PartProps) {
  const { id, project, actions } = props;
  const shows = partShown(part);
  const { data } = project.editing;
  const words = WORDS.things.skill;
  const { cost = "", below, class: user, target, effects } = thingAt(data, "skills", id);
  const blocks = listOf(effects).map((effect) => tableOf(effect));
  const enemyName = (enemy: string) => actions.nameOf(enemy, "enemies");
  const classOf = (one: string) => actions.nameOf(one, "classes");
  const users = enemiesWith(data, id);
  const learn = (cls: string) => void actions.run(id, [dataEdit(data, "skills", [id, "class"], cls || null), ...(cls ? [] : [dataEdit(data, "skills", [id, "level"], null)])], words.learns);
  const needsEnemy = blocks.some(({ do: kind }) => kind === "markEnemy") || target === "enemy";
  return (
    <>
      {shows("overview") && (
        <>
          <div className="numbers">
            <SelectField
              label={words.learns}
              hint={user === undefined ? words.learnsHint : undefined}
              data-key="class"
              value={typeof user === "string" ? user : ""}
              options={[{ value: "", label: words.nobodyLearns }, ...optionsOf(idsOf(data.classes), user, classOf)]}
              onChange={learn}
            />
            {user !== undefined && <NumberIn {...props} path={["level"]} label={words.level} min={1} max={99} isOptional />}
          </div>
          <SelectField
            label={words.cost}
            hint={words.costHint}
            data-key="cost"
            value={cost}
            options={optionsOf(SKILL_COSTS, cost, (one) => words.costs[one as keyof typeof words.costs] ?? one)}
            onChange={(next) => void actions.set(id, ["cost"], next, words.cost)}
          />
          {needsEnemy && (
            <SelectField
              label={words.target}
              data-key="target"
              value={target ?? "self"}
              options={optionsOf(TARGETS, target, (one) => words.targets[one as keyof typeof words.targets] ?? one)}
              onChange={(next) => void actions.set(id, ["target"], next, words.target)}
            />
      )}
      <div className="numbers">
        <NumberIn {...props} path={["uses"]} label={words.uses} hint={words.usesHint} min={1} max={99} isOptional />
        <NumberIn {...props} path={["hp"]} label={words.hp} hint={words.hpHint} min={1} max={999} isOptional />
        <NumberField
          label={words.below}
          hint={words.belowHint}
          data-key="below"
          value={typeof below === "number" ? percentOf(below) : null}
          min={1}
          max={100}
          isRequired={false}
          invalidText={WORDS.number(1, 100)}
          onCommit={(percent) => actions.set(id, ["below"], percent === null ? null : shareOf(percent), words.below)}
        />
      </div>
        </>
      )}
      {shows("effects") && <SkillEffects {...props} />}
      {shows("enemies") && (
        <FieldGroup label={words.users}>
          {users.length === 0 && <p className="hint">{words.nobody}</p>}
          {users.map((enemy) => (
            <Link key={enemy} className="link" href={addressOf("enemies", enemy)}>
              {enemyName(enemy)}
            </Link>
          ))}
        </FieldGroup>
      )}
    </>
  );
}
