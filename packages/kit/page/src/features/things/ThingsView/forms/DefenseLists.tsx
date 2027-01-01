import { AutocompleteField, FieldGroup, NumberField, RemovableList } from "@/shared/components";
import { WORDS } from "@/lang";
import { DEFENSES, type Defense, defensesOf, idsOf, takenPercentOf, typesInGroup, defensePercentOf, isAmount, rulePercentOf, setDefenses, setPercent, type Defended } from "@/shared/lib";
import type { FormProps } from "@/features/things/ThingsView/types";

interface DefenseListsProps extends FormProps {
  table: Defended;
  /** Only these lists (all four, if missing): a condition only resists. */
  kinds?: readonly Defense[];
}

/** The most a weak can add, in percent (ten times the damage). */
const MOST_WEAK = 900;

/** The damage types something is weak to, resists, is immune to or absorbs; for weak and resists, how much (empty: the game's rule). */
export function DefenseLists({ id, project, actions, table, kinds = DEFENSES }: DefenseListsProps) {
  const { data } = project.editing;
  const words = WORDS.things.defenses;
  const types = idsOf(data.damageTypes);
  // A group covers its types: it says so beside its name.
  const nameOf = (type: string) => (typesInGroup(data, type).length > 0 ? WORDS.things.damageType.asGroup(actions.nameOf(type, "damageTypes")) : actions.nameOf(type, "damageTypes"));
  if (types.length === 0) return <p className="hint">{words.none}</p>;
  return (
    <>
      {kinds.map((kind) => {
        const own = defensesOf(data, table, id, kind);
        const change = (next: readonly string[]) => void actions.run(id, setDefenses(data, table, id, kind, next), words[kind]);
        const others = types.filter((type) => !own.includes(type));
        const percentField = (type: string) => {
          if (!isAmount(kind)) return undefined;
          const max = kind === "resists" ? 100 : MOST_WEAK;
          // Weak 0 is plain damage, over what its group says.
          const least = kind === "weak" ? 0 : 1;
          const taken = takenPercentOf(data, table, id, type);
          return (
            <>
            <span className="defense__taken">{words.takes(taken)}</span>
            <NumberField
              label={words.percent(nameOf(type))}
              isLabelHidden
              data-key={`${kind}.${type}`}
              value={defensePercentOf(data, table, id, kind, type) ?? null}
              placeholder={String(rulePercentOf(data, kind))}
              min={least}
              max={max}
              isRequired={false}
              invalidText={WORDS.number(least, max)}
              onCommit={(next) => actions.run(id, setPercent(data, table, id, kind, type, next ?? undefined), words[kind])}
            />
            </>
          );
        };
        return (
          <FieldGroup key={kind} label={words[kind]}>
            <p className="hint">{isAmount(kind) ? words.percentHint[kind](rulePercentOf(data, kind)) : words.hints[kind]}</p>
            <RemovableList items={own.map((type) => ({ id: type, name: nameOf(type), field: percentField(type) }))} removeLabel={words.remove} onRemove={(type) => change(own.filter((one) => one !== type))} />
            {others.length > 0 && (
              <AutocompleteField
                label={words.add}
                isLabelHidden
                data-key={kind}
                value=""
                options={[{ value: "", label: words.add }, ...others.map((type) => ({ value: type, label: nameOf(type) }))]}
                onChange={(type) => type && change([...own, type])}
              />
            )}
          </FieldGroup>
        );
      })}
    </>
  );
}
