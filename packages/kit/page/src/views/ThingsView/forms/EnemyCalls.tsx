import { FieldGroup, GameText, NumberField, RemovableList, SelectField } from "../../../components";
import { WORDS } from "../../../lang";
import { idsOf, rowAt, setSummons, textsOf, thingAt } from "../../../lib";
import type { FormProps } from "../types";

const HALF = 0.5;

/** The enemies that one calls when it is hurt, and the line that says it. */
export function EnemyCalls({ id, project, actions }: FormProps) {
  const { data, texts, langs } = project.editing;
  const words = WORDS.things.enemy;
  const { below = HALF, enemies } = thingAt(data, "enemies", id).summons ?? {};
  const called = textsOf(enemies);
  const call = (next: readonly string[]) => void actions.run(id, setSummons(data, texts, langs, id, { below, enemies: next }), words.calls);
  return (
    <FieldGroup label={words.calls}>
      <p className="hint">{words.callsHint}</p>
      <RemovableList items={called.map((other) => ({ id: other, name: actions.nameOf(other) }))} removeLabel={words.uncall} onRemove={(_, index) => call(called.filter((__, i) => i !== index))} />
      <SelectField
        label={words.call}
        isLabelHidden
        data-key="call"
        value=""
        options={[{ value: "", label: words.call }, ...idsOf(data.enemies).map((other) => ({ value: other, label: actions.nameOf(other) }))]}
        onChange={(other) => other && call([...called, other])}
      />
      {called.length > 0 && (
        <>
          <NumberField
            label={words.below}
            data-key="below"
            value={Math.round(below * 100)}
            min={1}
            max={100}
            isRequired
            invalidText={WORDS.number(1, 100)}
            onCommit={(share) => share !== null && actions.set(id, ["summons", "below"], share / 100, words.below)}
          />
          {langs.map((lang) => (
            <GameText key={lang} row={rowAt(texts, ["content", "summons", id])} lang={lang} problems={project.problems} label={words.line} hasLabel />
          ))}
        </>
      )}
    </FieldGroup>
  );
}
