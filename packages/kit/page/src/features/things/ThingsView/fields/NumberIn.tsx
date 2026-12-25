import { NumberField } from "@/shared/components";
import { WORDS } from "@/lang";
import { valueAt } from "@/shared/lib";
import type { ThingFieldProps } from "@/features/things/ThingsView/types";
import { rowOf } from "@/features/things/ThingsView/utils";

interface NumberInProps extends ThingFieldProps {
  min?: number;
  max?: number;
  /** Nothing written is the same as not saying it. */
  isOptional?: boolean;
}

export function NumberIn({ id, project, actions, path, label, hint, info, min = -99, max, isOptional = false }: NumberInProps) {
  const value = valueAt(rowOf(project, actions.table, id), path);
  return (
    <NumberField
      label={label}
      hint={hint}
      info={info}
      data-key={path.join(".")}
      value={typeof value === "number" ? value : null}
      min={min}
      max={max}
      isRequired={!isOptional}
      invalidText={WORDS.number(min, max)}
      onCommit={(next) => actions.set(id, path, isOptional && next === 0 ? null : next, label)}
    />
  );
}
