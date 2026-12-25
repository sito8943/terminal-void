import { faXmark } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { IconButton } from "@sito/ui";
import { WORDS } from "@/lang";
import { addressOf, idsOf } from "@/shared/lib";
import { Link, NumberField, SelectField } from "@/shared/components";
import type { FormProps } from "@/features/things/ThingsView/types";
import { portraitsOf } from "@/features/things/ThingsView/utils";

interface CalledProps extends Pick<FormProps, "project" | "actions"> {
  /** One id per enemy called: the same one may be there several times. */
  called: readonly string[];
  dataKey: string;
  onChange: (next: readonly string[]) => void;
}

/** Each enemy once, in the order first called, with how many. */
const countsOf = (called: readonly string[]): [string, number][] => [...new Set(called)].map((enemy) => [enemy, called.filter((one) => one === enemy).length]);

/** Who a skill or spell calls: one row per enemy, with its picture, how many come and a ✕, and a menu to add one. */
export function CalledEnemies({ called, dataKey, project, actions, onChange }: CalledProps) {
  const words = WORDS.things.called;
  const { data } = project.editing;
  const counts = countsOf(called);
  const set = (enemy: string, times: number) => onChange(counts.flatMap(([one, n]) => Array.from({ length: one === enemy ? times : n }, () => one)));
  const name = (enemy: string) => actions.nameOf(enemy, "enemies");
  return (
    <div className="called">
      {counts.length > 0 && (
        <ul className="called__list">
          {counts.map(([enemy, times]) => {
            const picture = portraitsOf(project, "enemies", enemy, actions.nameOf).find((one) => one.picture)?.picture;
            return (
              <li key={enemy} className="called__row">
                <Link className="user called__enemy" href={addressOf("enemies", enemy)}>
                  <span className="user__picture" aria-hidden="true">
                    {picture ? <img src={picture} alt="" loading="lazy" /> : name(enemy).charAt(0).toUpperCase()}
                  </span>
                  <span className="user__name">{name(enemy)}</span>
                </Link>
                <NumberField label={words.howMany(name(enemy))} isLabelHidden data-key={`${dataKey}.${enemy}`} value={times} min={1} max={10} isRequired invalidText={WORDS.number(1, 10)} onCommit={(next) => next !== null && set(enemy, next)} />
                <IconButton size="sm" aria-label={words.remove(name(enemy))} title={words.remove(name(enemy))} icon={<FontAwesomeIcon icon={faXmark} />} onClick={() => set(enemy, 0)} />
              </li>
            );
          })}
        </ul>
      )}
      <SelectField
        label={words.add}
        isLabelHidden
        data-key={`${dataKey}.add`}
        value=""
        options={[{ value: "", label: words.add }, ...idsOf(data.enemies).filter((enemy) => !called.includes(enemy)).map((enemy) => ({ value: enemy, label: name(enemy) }))]}
        onChange={(enemy) => enemy && onChange([...called, enemy])}
      />
    </div>
  );
}
