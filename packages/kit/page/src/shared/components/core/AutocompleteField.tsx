import { faChevronDown } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useEffect, useId, useLayoutEffect, useRef, useState, type ComponentPropsWithRef, type KeyboardEvent } from "react";
import { AutocompleteOption } from "./AutocompleteOption";
import { Field } from "./Field";
import type { FieldProps, Option, OptionGroup } from "./types";
import { filterOptions, flatOptions, placeList, stepOption } from "./utils";

interface AutocompleteFieldProps extends FieldProps, Omit<ComponentPropsWithRef<"input">, "id" | "className" | "value" | "children" | "onChange" | "type" | "size"> {
  value: string;
  options: readonly (Option | OptionGroup)[];
  onChange: (value: string) => void;
}

/** A select that is searched by typing: the ARIA combobox, with its list under it. */
export function AutocompleteField({ label, isLabelHidden, hint, info, error, warning, value, options, onChange, disabled, ...rest }: AutocompleteFieldProps) {
  // What was typed since the list opened; null: nothing, so the field shows what is picked and the list has everything.
  const [typed, setTyped] = useState<string | null>(null);
  const [isOpen, setOpen] = useState(false);
  const [at, setAt] = useState<number>();
  const listId = useId();
  const input = useRef<HTMLInputElement>(null);
  const shown = filterOptions(options, typed ?? "");
  const rows = flatOptions(shown);
  const picked = flatOptions(options).find((one) => one.value === value)?.label ?? value;
  // Where the keyboard is: on what was moved to, else on what is picked, else (something typed) on the first that fits.
  const usual = typed === null ? rows.findIndex((one) => one.value === value) : stepOption(rows, -1, 1);
  const active = at !== undefined && at < rows.length ? at : usual;
  const isListed = isOpen && rows.length > 0;
  const idOf = (index: number) => `${listId}-${index}`;

  const close = () => {
    setOpen(false);
    setTyped(null);
    setAt(undefined);
  };
  const pick = (next: Option | undefined) => {
    if (!next || next.disabled) return;
    close();
    if (next.value !== value) onChange(next.value);
  };

  useEffect(() => {
    if (isListed) document.getElementById(`${listId}-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [isListed, active, listId]);

  // Still in the field after a pick or Escape: what is typed next takes the place of all of it.
  useLayoutEffect(() => {
    if (typed === null && document.activeElement === input.current) input.current?.select();
  }, [typed, value, picked]);

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const { key } = event;
    if (key === "ArrowDown" || key === "ArrowUp") {
      event.preventDefault();
      if (!isOpen) return setOpen(true);
      setAt(stepOption(rows, active, key === "ArrowDown" ? 1 : -1));
    } else if (key === "Enter") {
      // Never the form's: a select doesn't send it either.
      event.preventDefault();
      if (isListed) pick(rows[active]);
    } else if (key === "Escape" && isOpen) {
      // Only the list closes, not what is around it.
      event.preventDefault();
      event.stopPropagation();
      close();
    }
  };

  const row = (option: Option) => {
    const index = rows.indexOf(option);
    return <AutocompleteOption key={option.value} id={idOf(index)} option={option} isActive={index === active} isSelected={option.value === value} onPick={() => pick(option)} />;
  };

  return (
    <Field {...{ label, isLabelHidden, hint, info, error, warning }}>
      {(control) => (
        <span className="select combo">
          <input
            {...rest}
            {...control}
            ref={input}
            aria-label={rest["aria-label"] ?? control["aria-label"]}
            className="control select__control"
            type="text"
            role="combobox"
            aria-expanded={isListed}
            aria-controls={isListed ? listId : undefined}
            aria-autocomplete="list"
            aria-activedescendant={isListed && active >= 0 ? idOf(active) : undefined}
            autoComplete="off"
            spellCheck={false}
            disabled={disabled}
            value={typed ?? picked}
            // All of it marked: what is typed takes its place.
            onFocus={(event) => event.target.select()}
            onClick={(event) => {
              if (typed === null) event.currentTarget.select();
              setOpen(true);
            }}
            onChange={(event) => {
              setTyped(event.target.value);
              setAt(undefined);
              setOpen(true);
            }}
            onKeyDown={onKeyDown}
            onBlur={close}
          />
          <FontAwesomeIcon className="select__chevron" icon={faChevronDown} />
          {isListed && (
            <ul ref={placeList} popover="manual" className="combo__list" id={listId} role="listbox" aria-label={label} onMouseDown={(event) => event.preventDefault()}>
              {shown.map((option) =>
                "options" in option ? (
                  <li key={`group ${option.label}`} role="presentation">
                    <ul role="group" aria-label={option.label}>
                      <li className="combo__heading" role="presentation">
                        {option.label}
                      </li>
                      {option.options.map(row)}
                    </ul>
                  </li>
                ) : (
                  row(option)
                ),
              )}
            </ul>
          )}
        </span>
      )}
    </Field>
  );
}
