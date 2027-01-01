import { faXmark } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { IconButton } from "@sito/ui";
import { WORDS } from "@/lang";
import { addressOf, type ThingTable } from "@/shared/lib";
import { AutocompleteField, Link, NumberField } from "@/shared/components";
import type { FormProps } from "@/features/things/ThingsView/types";
import { portraitsOf } from "@/features/things/ThingsView/utils";

export interface NumberedWords {
  add: string;
  /** Over the column of numbers, once. */
  head: string;
  /** The hidden label of the number of one row. */
  numberOf: (name: string) => string;
  remove: (name: string) => string;
}

interface NumberedProps extends Pick<FormProps, "project" | "actions"> {
  table: ThingTable;
  /** Each id once, with its number. */
  rows: readonly (readonly [string, number])[];
  /** What the menu can add. */
  addable: readonly string[];
  min: number;
  max: number;
  dataKey: string;
  words: NumberedWords;
  /** 0 takes the row out. */
  onSet: (id: string, value: number) => void;
}

/** Rows of things with a number each (how many come, from which level): a picture card that opens it, the number and a ✕, and a menu to add one. */
export function NumberedLinks({ table, rows, addable, min, max, dataKey, words, project, actions, onSet }: NumberedProps) {
  const name = (one: string) => actions.nameOf(one, table);
  return (
    <div className="called">
      {rows.length > 0 && (
        <ul className="called__list">
          <li className="called__row called__head" aria-hidden="true">
            <span />
            <span className="levels__head">{words.head}</span>
            <span />
          </li>
          {rows.map(([one, value]) => {
            const picture = portraitsOf(project, table, one, actions.nameOf).find((portrait) => portrait.picture)?.picture;
            return (
              <li key={one} className="called__row">
                <Link className="user called__enemy" href={addressOf(table, one)}>
                  <span className="user__picture" aria-hidden="true">
                    {picture ? <img src={picture} alt="" loading="lazy" /> : name(one).charAt(0).toUpperCase()}
                  </span>
                  <span className="user__name">{name(one)}</span>
                </Link>
                <NumberField label={words.numberOf(name(one))} isLabelHidden data-key={`${dataKey}.${one}`} value={value} min={min} max={max} isRequired invalidText={WORDS.number(min, max)} onCommit={(next) => next !== null && onSet(one, next)} />
                <IconButton size="sm" aria-label={words.remove(name(one))} title={words.remove(name(one))} icon={<FontAwesomeIcon icon={faXmark} />} onClick={() => onSet(one, 0)} />
              </li>
            );
          })}
        </ul>
      )}
      {addable.length > 0 && (
        <AutocompleteField
          label={words.add}
          isLabelHidden
          data-key={`${dataKey}.add`}
          value=""
          options={[{ value: "", label: words.add }, ...addable.map((one) => ({ value: one, label: name(one) }))]}
          onChange={(one) => one && onSet(one, min)}
        />
      )}
    </div>
  );
}
