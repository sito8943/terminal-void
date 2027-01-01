import { faTrash } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Button } from "@sito/ui";
import { AutocompleteField, FieldGroup, NumberField, SelectField, Switch } from "@/shared/components";
import { WORDS } from "@/lang";
import {
  idsOf,
  MECHANIC_CONDITIONS,
  MECHANIC_COSTS,
  mechanicsOf,
  newMechanic,
  percentOf,
  setMechanics,
  shareOf,
  triggerOf,
  withCondition,
  withCost,
  withPays,
  withTrigger,
  withUses,
  type MechanicData,
} from "@/shared/lib";
import type { FormProps } from "@/features/things/ThingsView/types";

/** What an enemy does by itself when something is true: each mechanic has its conditions, what it triggers, how often and what it takes. */
export function EnemyMechanics({ id, project, actions }: FormProps) {
  const { data } = project.editing;
  const words = WORDS.things.enemy.mechanics;
  const list = mechanicsOf(data, id);
  const change = (next: readonly MechanicData[]) => actions.run(id, setMechanics(data, id, next), words.label);
  const edit = (index: number, make: (mechanic: MechanicData) => MechanicData) => change(list.map((mechanic, i) => (i === index ? make(mechanic) : mechanic)));
  const triggers = [
    ...idsOf(data.spells).map((spell) => ({ value: `cast:${spell}`, label: words.spellOf(actions.nameOf(spell, "spells")) })),
    ...idsOf(data.skills).map((skill) => ({ value: `use:${skill}`, label: words.skillOf(actions.nameOf(skill, "skills")) })),
  ];
  return (
    <FieldGroup label={words.label}>
      <p className="hint">{words.hint}</p>
      {list.map((mechanic, index) => {
        const trigger = triggerOf(mechanic);
        const options = trigger === "" || triggers.some(({ value }) => value === trigger) ? triggers : [...triggers, { value: trigger, label: trigger.slice(trigger.indexOf(":") + 1) }];
        return (
          <div key={index} className="group__body" role="group" aria-label={words.group(index + 1)}>
            <div className="numbers">
              {MECHANIC_CONDITIONS.filter(({ kind }) => kind !== "switch").map(({ key, kind, min = 1, max = 99 }) => {
                const text = words.when[key];
                const value = mechanic.when?.[key];
                const isShare = kind === "share";
                return (
                  <NumberField
                    key={key}
                    label={text.label}
                    hint={text.hint}
                    data-key={`${index}.${key}`}
                    value={typeof value === "number" ? (isShare ? percentOf(value) : value) : null}
                    min={isShare ? 1 : min}
                    max={isShare ? 100 : max}
                    isRequired={false}
                    invalidText={WORDS.number(isShare ? 1 : min, isShare ? 100 : max)}
                    onCommit={(next) => edit(index, (m) => withCondition(m, key, next === null ? null : isShare ? shareOf(next) : next))}
                  />
                );
              })}
            </div>
            {MECHANIC_CONDITIONS.filter(({ kind }) => kind === "switch").map(({ key }) => (
              <div key={key}>
                <Switch label={words.when[key].label} data-key={`${index}.${key}`} isOn={mechanic.when?.[key] === true} onChange={(next) => void edit(index, (m) => withCondition(m, key, next))} />
                <p className="hint">{words.when[key].hint}</p>
              </div>
            ))}
            <AutocompleteField
              label={words.trigger}
              data-key={`${index}.trigger`}
              value={trigger}
              options={[...(trigger === "" ? [{ value: "", label: words.pick }] : []), ...options]}
              onChange={(next) => next && void edit(index, (m) => withTrigger(m, next))}
            />
            <div>
              <Switch label={words.pays} data-key={`${index}.pays`} isOn={mechanic.pays === true} onChange={(next) => void edit(index, (m) => withPays(m, next))} />
              <p className="hint">{words.paysHint}</p>
            </div>
            <div className="numbers">
              <NumberField
                label={words.uses}
                hint={words.usesHint}
                data-key={`${index}.uses`}
                value={mechanic.uses ?? null}
                min={1}
                max={99}
                isRequired={false}
                invalidText={WORDS.number(1, 99)}
                onCommit={(next) => edit(index, (m) => withUses(m, next))}
              />
              {mechanic.pays !== true && (
                <SelectField
                  label={words.cost}
                  hint={words.costHint}
                  data-key={`${index}.cost`}
                  value={mechanic.cost ?? "free"}
                  options={MECHANIC_COSTS.map((cost) => ({ value: cost, label: words.costs[cost] }))}
                  onChange={(next) => void edit(index, (m) => withCost(m, next))}
                />
              )}
            </div>
            <div>
              <Button variant="outlined" color="error" size="sm" onClick={() => void change(list.filter((_, i) => i !== index))}>
                <FontAwesomeIcon icon={faTrash} />
                {words.remove}
              </Button>
            </div>
          </div>
        );
      })}
      <div>
        <Button variant="outlined" size="sm" onClick={() => void change([...list, newMechanic(data)])}>
          {words.add}
        </Button>
      </div>
    </FieldGroup>
  );
}
