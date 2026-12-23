import { faPlus, faXmark } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Button, IconButton } from "@sito/ui";
import { FieldGroup, NumberField } from "../../../components";
import { WORDS } from "../../../lang";
import { thingAt, valueAt } from "../../../lib";
import type { FormProps } from "../types";

const FIRST_ARMOR = 12;
const NO_LIMIT = 99;

/** The armor of a class, that gets better at some levels. The first one is always from level 1, and they stay in order. */
export function ArmorLevels({ id, project, actions }: FormProps) {
  const { data } = project.editing;
  const words = WORDS.things.class;
  const armor = thingAt(data, "classes", id).armor ?? [];
  const last = armor.at(-1);
  const top = valueAt(data.rules, ["maxLevel"]);
  const maxLevel = typeof top === "number" ? top : NO_LIMIT;
  const save = (next: typeof armor) => actions.set(id, ["armor"], next, words.armor);
  const change = (index: number, row: readonly [number, number]) => save(armor.map((own, i) => (i === index ? row : own)));

  return (
    <FieldGroup label={words.armor}>
      <p className="hint">{words.armorHint}</p>
      {armor.map(([level, ac], index) => {
        const min = (armor[index - 1]?.[0] ?? 0) + 1;
        const max = index === 0 ? 1 : (armor[index + 1]?.[0] ?? maxLevel + 1) - 1;
        return (
          <div key={level} className="levels">
            <NumberField
              label={words.fromLevel}
              data-key={`level-${index}`}
              value={level}
              min={min}
              max={max}
              disabled={index === 0}
              isRequired
              invalidText={WORDS.number(min, max)}
              onCommit={(next) => next !== null && change(index, [next, ac])}
            />
            <NumberField label={words.ac} data-key={`ac-${index}`} value={ac} min={0} isRequired invalidText={WORDS.number(0, undefined)} onCommit={(next) => next !== null && change(index, [level, next])} />
            {index > 0 && <IconButton size="sm" aria-label={words.removeLevel(level)} icon={<FontAwesomeIcon icon={faXmark} />} onClick={() => void save(armor.filter((_, i) => i !== index))} />}
          </div>
        );
      })}
      {(!last || last[0] < maxLevel) && (
        <div>
          <Button variant="outlined" size="sm" onClick={() => void save([...armor, last ? [last[0] + 1, last[1] + 1] : [1, FIRST_ARMOR]])}>
            <FontAwesomeIcon icon={faPlus} />
            {words.addLevel}
          </Button>
        </div>
      )}
    </FieldGroup>
  );
}
