import { FieldGroup, Link, RemovableList, SelectField } from "@/shared/components";
import { WORDS } from "@/lang";
import { addressOf, idsOf, setSpells, spellsOf } from "@/shared/lib";
import { NumberIn } from "@/features/things/ThingsView/fields";
import type { FormProps } from "@/features/things/ThingsView/types";

/** The spells an enemy casts, and what it pays them with. */
export function EnemySpells(props: FormProps) {
  const { id, project, actions } = props;
  const { data } = project.editing;
  const words = WORDS.things.enemy;
  const spells = spellsOf(data, id);
  const nameOf = (spell: string) => actions.nameOf(spell, "spells");
  const change = (next: readonly string[]) => void actions.run(id, setSpells(data, id, next), words.spells);
  const items = spells.map((spell) => ({
    id: spell,
    name: nameOf(spell),
    field: (
      <Link className="link" href={addressOf("spells", spell)} aria-label={words.changeWhat(nameOf(spell))}>
        {words.change}
      </Link>
    ),
  }));
  const others = idsOf(data.spells).filter((spell) => !spells.includes(spell));
  return (
    <FieldGroup label={words.spells}>
      <p className="hint">{words.spellsHint}</p>
      <div className="numbers">
        <NumberIn {...props} path={["mp"]} label={words.mp} min={0} isOptional />
        <NumberIn {...props} path={["spellDc"]} label={words.spellDc} hint={words.spellDcHint} min={0} isOptional />
      </div>
      <RemovableList items={items} removeLabel={words.uncast} onRemove={(spell) => change(spells.filter((one) => one !== spell))} />
      {others.length > 0 && (
        <SelectField
          label={words.cast}
          isLabelHidden
          data-key="spell"
          value=""
          options={[{ value: "", label: words.cast }, ...others.map((spell) => ({ value: spell, label: nameOf(spell) }))]}
          onChange={(spell) => spell && change([...spells, spell])}
        />
      )}
    </FieldGroup>
  );
}
