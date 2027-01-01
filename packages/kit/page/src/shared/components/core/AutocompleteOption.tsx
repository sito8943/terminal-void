import type { Option } from "./types";

interface AutocompleteOptionProps {
  id: string;
  option: Option;
  isActive: boolean;
  isSelected: boolean;
  onPick: () => void;
}

/** One row of an autocomplete's list. */
export function AutocompleteOption({ id, option: { label, disabled }, isActive, isSelected, onPick }: AutocompleteOptionProps) {
  return (
    // The press must not blur the input: that would close the list before it counts.
    <li
      id={id}
      role="option"
      aria-selected={isSelected}
      aria-disabled={disabled || undefined}
      className={isActive ? "combo__option combo__option--on" : "combo__option"}
      onMouseDown={(event) => event.preventDefault()}
      onClick={disabled ? undefined : onPick}
    >
      {label}
    </li>
  );
}
