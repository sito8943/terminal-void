import { AutocompleteField, FieldGroup, RemovableList } from "@/shared/components";

interface PickedListProps {
  label: string;
  info: string;
  /** What none of them picked means. */
  empty: string;
  add: string;
  removeLabel: (name: string) => string;
  /** Its key for tests and focus. */
  dataKey: string;
  picked: readonly string[];
  /** All there is to pick from. */
  all: readonly string[];
  nameOf: (id: string) => string;
  onChange: (next: readonly string[]) => void;
}

/** Some of a list: the ones picked, each to take out, and a select to add another. */
export function PickedList({ label, info, empty, add, removeLabel, dataKey, picked, all, nameOf, onChange }: PickedListProps) {
  const addable = all.filter((one) => !picked.includes(one));
  return (
    <FieldGroup label={label} info={info}>
      {picked.length === 0 && <p className="hint">{empty}</p>}
      <RemovableList items={picked.map((one) => ({ id: one, name: nameOf(one) }))} removeLabel={removeLabel} onRemove={(one) => onChange(picked.filter((other) => other !== one))} />
      {addable.length > 0 && (
        <AutocompleteField label={add} isLabelHidden data-key={dataKey} value="" options={[{ value: "", label: add }, ...addable.map((one) => ({ value: one, label: nameOf(one) }))]} onChange={(one) => one && onChange([...picked, one])} />
      )}
    </FieldGroup>
  );
}
