import { FieldGroup, GameText, Link, NumberField, RemovableList, SelectField } from "@/shared/components";
import { WORDS } from "@/lang";
import { addressOf, calledBy, enemiesWith, idsOf, percentOf, rowAt, setCalled, shareOf, SKILL_COSTS, thingAt } from "@/shared/lib";
import { NumberIn } from "@/features/things/ThingsView/fields";
import type { FormProps } from "@/features/things/ThingsView/types";
import { optionsOf } from "@/features/things/ThingsView/utils";

/** A skill of enemies: when they use it, what it takes from their turn and who it calls. */
export function SkillForm(props: FormProps) {
  const { id, project, actions } = props;
  const { data, texts } = project.editing;
  const words = WORDS.things.skill;
  const { cost = "", below } = thingAt(data, "enemySkills", id);
  const called = calledBy(data, id);
  const enemyName = (enemy: string) => actions.nameOf(enemy, "enemies");
  const call = (next: readonly string[]) => void actions.run(id, setCalled(data, id, next), words.calls);
  const users = enemiesWith(data, id);
  return (
    <>
      <FieldGroup label={words.used}>
        <GameText row={rowAt(texts, ["content", "enemySkills", id, "used"])} />
      </FieldGroup>
      <SelectField
        label={words.cost}
        hint={words.costHint}
        data-key="cost"
        value={cost}
        options={optionsOf(SKILL_COSTS, cost, (one) => words.costs[one as keyof typeof words.costs] ?? one)}
        onChange={(next) => void actions.set(id, ["cost"], next, words.cost)}
      />
      <div className="numbers">
        <NumberIn {...props} path={["uses"]} label={words.uses} hint={words.usesHint} min={1} max={99} isOptional />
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
      <FieldGroup label={words.calls}>
        <p className="hint">{words.callsHint}</p>
        <RemovableList items={called.map((enemy) => ({ id: enemy, name: enemyName(enemy) }))} removeLabel={words.uncall} onRemove={(_, index) => call(called.filter((__, i) => i !== index))} />
        <SelectField
          label={words.call}
          isLabelHidden
          data-key="call"
          value=""
          options={[{ value: "", label: words.call }, ...idsOf(data.enemies).map((enemy) => ({ value: enemy, label: enemyName(enemy) }))]}
          onChange={(enemy) => enemy && call([...called, enemy])}
        />
      </FieldGroup>
      <FieldGroup label={words.users}>
        {users.length === 0 && <p className="hint">{words.nobody}</p>}
        {users.map((enemy) => (
          <Link key={enemy} className="link" href={addressOf("enemies", enemy)}>
            {enemyName(enemy)}
          </Link>
        ))}
      </FieldGroup>
    </>
  );
}
