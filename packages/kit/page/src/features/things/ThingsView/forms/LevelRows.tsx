import { faPlus, faXmark } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Button, IconButton } from "@sito/ui";
import type { ReactNode } from "react";
import { FieldGroup, NumberField } from "@/shared/components";
import { WORDS } from "@/lang";
import { fromLevelRows, levelRows, type ByLevel } from "@/shared/lib";

interface LevelRowsProps {
  label: string;
  info: string;
  /** What is beside each level is called. */
  head: string;
  table: ByLevel | undefined;
  maxLevel: number;
  /** A new row: where the first one goes, and what it starts with. */
  first: { level: number; value: string };
  /** One row has to stay. */
  isRequired?: boolean;
  dataKey: string;
  field: (value: string, level: number, onChange: (next: string) => void) => ReactNode;
  /** The new table; null when it is empty. */
  onChange: (next: ByLevel | null) => void;
}

/** A small table by level: the level and what comes at it, in order. */
export function LevelRows({ label, info, head, table, maxLevel, first, isRequired = false, dataKey, field, onChange }: LevelRowsProps) {
  const words = WORDS.things.skill.fields;
  const rows = levelRows(table);
  const last = rows.at(-1);
  const save = (next: readonly (readonly [number, string])[]) => onChange(fromLevelRows(next));
  const change = (index: number, row: readonly [number, string]) => save(rows.map((own, i) => (i === index ? row : own)));

  return (
    <div className="effect__saves">
      <FieldGroup label={label} info={info}>
        {rows.length > 0 && (
          <div className="levels levels--wide" aria-hidden="true">
            <span className="field__label levels__head">{words.fromLevel}</span>
            <span className="field__label levels__head">{head}</span>
          </div>
        )}
        {rows.map(([level, value], index) => {
          const min = (rows[index - 1]?.[0] ?? 0) + 1;
          const max = (rows[index + 1]?.[0] ?? maxLevel + 1) - 1;
          return (
            <div key={level} className="levels levels--wide">
              <NumberField
                label={words.fromLevel}
                isLabelHidden
                data-key={`${dataKey}.${index}.level`}
                value={level}
                min={min}
                max={max}
                isRequired
                invalidText={WORDS.number(min, max)}
                onCommit={(next) => next !== null && change(index, [next, value])}
              />
              {field(value, level, (next) => change(index, [level, next]))}
              {(!isRequired || rows.length > 1) && <IconButton size="sm" aria-label={words.removeLevel(level)} icon={<FontAwesomeIcon icon={faXmark} />} onClick={() => save(rows.filter((_, i) => i !== index))} />}
            </div>
          );
        })}
        {(!last || last[0] < maxLevel) && (
          <div>
            <Button variant="outlined" size="sm" onClick={() => save([...rows, last ? [last[0] + 1, last[1]] : [first.level, first.value]])}>
              <FontAwesomeIcon icon={faPlus} />
              {words.addLevel}
            </Button>
          </div>
        )}
      </FieldGroup>
    </div>
  );
}
