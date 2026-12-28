import { FieldGroup, NumberField, RemovableList, SelectField } from "@/shared/components";
import { WORDS } from "@/lang";
import { defensesOf, groupOf, idsOf, rulePercentOf, setDefenses, setTaken, takenOf, takenTypesOf, typesInGroup, type Defended } from "@/shared/lib";
import type { FormProps } from "@/features/things/ThingsView/types";

interface DefenseListsProps extends FormProps {
  table: Defended;
}

/** The most it can take, in percent (ten times the damage). */
const MOST_TAKEN = 1000;
/** The lists of damage types that are only names: none of it, or healed. */
const LISTS = ["immune", "absorbs"] as const;

/** How much of each damage type something takes (weak and resists as one percent), and those it is immune to or absorbs. */
export function DefenseLists({ id, project, actions, table }: DefenseListsProps) {
  const { data } = project.editing;
  const words = WORDS.things.defenses;
  const types = idsOf(data.damageTypes);
  // A group covers its types: it says so beside its name.
  const nameOf = (type: string) => (typesInGroup(data, type).length > 0 ? WORDS.things.damageType.asGroup(actions.nameOf(type, "damageTypes")) : actions.nameOf(type, "damageTypes"));
  if (types.length === 0) return <p className="hint">{words.none}</p>;

  const taken = takenTypesOf(data, table, id);
  const setOne = (type: string, percent: number | undefined) => void actions.run(id, setTaken(data, table, id, type, percent), words.taken);
  // What its group says, for a type whose own replaces it.
  const overGroup = (type: string) => {
    const group = groupOf(data, type);
    const groupTaken = group === undefined ? undefined : takenOf(data, table, id, group);
    return group === undefined || groupTaken === undefined ? undefined : words.overGroup(actions.nameOf(group, "damageTypes"), groupTaken);
  };
  const addable = (own: readonly string[]) => types.filter((type) => !own.includes(type));
  const adder = (key: string, own: readonly string[], add: (type: string) => void) =>
    addable(own).length > 0 && (
      <SelectField label={words.add} isLabelHidden data-key={key} value="" options={[{ value: "", label: words.add }, ...addable(own).map((type) => ({ value: type, label: nameOf(type) }))]} onChange={(type) => type && add(type)} />
    );

  return (
    <>
      <FieldGroup label={words.taken}>
        <p className="hint">{words.takenHint}</p>
        <RemovableList
          items={taken.map((type) => ({
            id: type,
            name: nameOf(type),
            field: (
              <>
                {overGroup(type) && <span className="defense__taken">{overGroup(type)}</span>}
                <NumberField
                  label={words.percent(nameOf(type))}
                  isLabelHidden
                  data-key={`taken.${type}`}
                  value={takenOf(data, table, id, type) ?? null}
                  min={0}
                  max={MOST_TAKEN}
                  isRequired
                  invalidText={WORDS.number(0, MOST_TAKEN)}
                  onCommit={(next) => next !== null && setOne(type, next)}
                />
                <span className="defense__unit">%</span>
              </>
            ),
          }))}
          removeLabel={words.remove}
          onRemove={(type) => setOne(type, undefined)}
        />
        {adder("taken", taken, (type) => setOne(type, 100 - rulePercentOf(data, "resists")))}
      </FieldGroup>
      {LISTS.map((kind) => {
        const own = defensesOf(data, table, id, kind);
        const change = (next: readonly string[]) => void actions.run(id, setDefenses(data, table, id, kind, next), words[kind]);
        return (
          <FieldGroup key={kind} label={words[kind]}>
            <p className="hint">{words.hints[kind]}</p>
            <RemovableList items={own.map((type) => ({ id: type, name: nameOf(type) }))} removeLabel={words.remove} onRemove={(type) => change(own.filter((one) => one !== type))} />
            {adder(kind, own, (type) => change([...own, type]))}
          </FieldGroup>
        );
      })}
    </>
  );
}
