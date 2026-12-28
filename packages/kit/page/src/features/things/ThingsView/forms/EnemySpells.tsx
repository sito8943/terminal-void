import { FieldGroup, SelectField } from "@/shared/components";
import { WORDS } from "@/lang";
import { idsOf, setSpells, spellsOf, thingAt, valueAt } from "@/shared/lib";
import { NumberIn } from "@/features/things/ThingsView/fields";
import type { FormProps } from "@/features/things/ThingsView/types";
import { ThingLinks } from "./UsedBy";

/** The spells an enemy casts, as cards in its order, and what it pays them with. */
export function EnemySpells(props: FormProps) {
  const { id, project, actions } = props;
  const { data } = project.editing;
  const words = WORDS.things.enemy;
  const spells = spellsOf(data, id);
  const nameOf = (spell: string) => actions.nameOf(spell, "spells");
  const change = (next: readonly string[]) => void actions.run(id, setSpells(data, id, next), words.spells);
  const others = idsOf(data.spells).filter((spell) => !spells.includes(spell));
  const costOf = (spell: string) => {
    const { cost } = thingAt(data, "spells", spell);
    return typeof cost === "number" ? WORDS.things.facts.mp(cost) : undefined;
  };
  return (
    <FieldGroup label={words.spells} info={words.spellsHint}>
      <div className="numbers">
        <NumberIn {...props} path={["mp"]} label={words.mp} min={0} isOptional />
        <NumberIn {...props} path={["regeneratesMp"]} label={words.regeneratesMp} hint={words.regeneratesMpHint} min={0.01} max={1} isDecimal isOptional />
        <NumberIn {...props} path={["spellDc"]} label={words.spellDc} hint={words.spellDcHint(valueAt(data.rules, ["spellDcBase"]))} min={0} isOptional />
      </div>
      <ThingLinks groups={[{ label: "", table: "spells", ids: spells, detailOf: costOf }]} project={project} actions={actions} removeLabel={words.uncast} onRemove={(spell) => change(spells.filter((one) => one !== spell))} />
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
