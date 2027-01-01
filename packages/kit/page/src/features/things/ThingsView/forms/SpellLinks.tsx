import { AutocompleteField } from "@/shared/components";
import { idsOf } from "@/shared/lib";
import type { FormProps } from "@/features/things/ThingsView/types";
import { ThingLinks } from "./UsedBy";

interface SpellLinksProps extends Pick<FormProps, "project" | "actions"> {
  spells: readonly string[];
  dataKey: string;
  words: { add: string; remove: (spell: string) => string };
  detailOf?: (spell: string) => string | undefined;
  onChange: (next: readonly string[]) => void;
}

/** A list of spells: a card for each, in its order, with a ✕, and a menu to add another. */
export function SpellLinks({ spells, dataKey, words, detailOf, project, actions, onChange }: SpellLinksProps) {
  const others = idsOf(project.editing.data.spells).filter((spell) => !spells.includes(spell));
  return (
    <>
      <ThingLinks groups={[{ label: "", table: "spells", ids: [...spells], detailOf }]} project={project} actions={actions} removeLabel={words.remove} onRemove={(spell) => onChange(spells.filter((one) => one !== spell))} />
      {others.length > 0 && (
        <AutocompleteField
          label={words.add}
          isLabelHidden
          data-key={dataKey}
          value=""
          options={[{ value: "", label: words.add }, ...others.map((spell) => ({ value: spell, label: actions.nameOf(spell, "spells") }))]}
          onChange={(spell) => spell && onChange([...spells, spell])}
        />
      )}
    </>
  );
}
