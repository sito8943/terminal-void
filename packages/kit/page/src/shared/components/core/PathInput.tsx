import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";

export interface PathItem {
  /** What is chosen when it is picked. */
  key: string;
  label: string;
  /** What Tab writes, and is shown small beside the label. */
  hint: string;
}

interface PathInputProps {
  value: string;
  label: string;
  placeholder: string;
  /** Over the list shown before anything is written. */
  recentLabel: string;
  recent: readonly PathItem[];
  suggest: (text: string) => readonly PathItem[];
  /** Enter, or a row pressed: what was written, and the row if one was chosen. */
  onGo: (typed: string, picked: PathItem | undefined) => void;
  onExit: () => void;
}

/** The address as text. Untouched it offers the last places; written, the places that have what is written (↑ ↓ to choose, Tab to complete, Enter to go, Escape to leave). */
export function PathInput({ value, label, placeholder, recentLabel, recent, suggest, onGo, onExit }: PathInputProps) {
  const [draft, setDraft] = useState(value);
  const [at, setAt] = useState(-1);
  const input = useRef<HTMLInputElement>(null);
  const listId = useId();
  const items = draft === value ? recent : suggest(draft);
  // The list may shrink under a row chosen before.
  const active = at < items.length ? at : -1;

  useEffect(() => {
    input.current?.focus();
    input.current?.select();
  }, []);

  const write = (text: string) => {
    setDraft(text);
    setAt(-1);
  };
  const go = (picked: PathItem | undefined) => {
    onGo(draft, picked);
    onExit();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const { key } = event;
    if ((key === "ArrowDown" || key === "ArrowUp") && items.length > 0) {
      event.preventDefault();
      const step = key === "ArrowDown" ? 1 : -1;
      setAt(active === -1 ? (step > 0 ? 0 : items.length - 1) : (active + step + items.length) % items.length);
    } else if (key === "Tab" && items.length > 0) {
      event.preventDefault();
      write(items[Math.max(active, 0)]?.hint ?? draft);
    } else if (key === "Enter") {
      event.preventDefault();
      go(items[active] as PathItem | undefined);
    } else if (key === "Escape") {
      event.preventDefault();
      onExit();
    }
  };

  return (
    <div className="path path--input">
      <input
        ref={input}
        className="control path__control"
        value={draft}
        placeholder={placeholder}
        aria-label={label}
        role="combobox"
        aria-expanded={items.length > 0}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={active === -1 ? undefined : `${listId}-${active}`}
        autoComplete="off"
        spellCheck={false}
        onChange={(event) => write(event.target.value)}
        onKeyDown={onKeyDown}
        onBlur={onExit}
      />
      {items.length > 0 && (
        <ul className="path__list" id={listId} role="listbox" aria-label={draft === value ? recentLabel : label}>
          {draft === value && (
            <li className="path__heading" role="presentation">
              {recentLabel}
            </li>
          )}
          {items.map((item, index) => (
            // The press must not blur the input: that would close the list before it counts.
            <li key={item.key} id={`${listId}-${index}`} role="option" aria-selected={index === active} className={index === active ? "path__item path__item--on" : "path__item"} onMouseDown={(event) => event.preventDefault()} onClick={() => go(item)}>
              <span className="path__name">{item.label}</span>
              <span className="path__hint">{item.hint}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
