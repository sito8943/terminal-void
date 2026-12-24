import { FieldGroup, RemovableList, SelectField } from "@/shared/components";
import { WORDS } from "@/lang";
import { DEFENSES, defensesOf, idsOf, setDefenses } from "@/shared/lib";
import type { FormProps } from "@/features/things/ThingsView/types";

interface DefenseListsProps extends FormProps {
  table: "enemies" | "enemyTypes";
}

/** The damage types something is weak to, resists, is immune to or absorbs. */
export function DefenseLists({ id, project, actions, table }: DefenseListsProps) {
  const { data } = project.editing;
  const words = WORDS.things.defenses;
  const types = idsOf(data.damageTypes);
  const nameOf = (type: string) => actions.nameOf(type, "damageTypes");
  if (types.length === 0) return <p className="hint">{words.none}</p>;
  return (
    <>
      {DEFENSES.map((kind) => {
        const own = defensesOf(data, table, id, kind);
        const change = (next: readonly string[]) => void actions.run(id, setDefenses(data, table, id, kind, next), words[kind]);
        const others = types.filter((type) => !own.includes(type));
        return (
          <FieldGroup key={kind} label={words[kind]}>
            <p className="hint">{words.hints[kind]}</p>
            <RemovableList items={own.map((type) => ({ id: type, name: nameOf(type) }))} removeLabel={words.remove} onRemove={(type) => change(own.filter((one) => one !== type))} />
            {others.length > 0 && (
              <SelectField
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
