import { useEffect, useId, useRef, type KeyboardEvent, type ReactNode } from "react";

export interface Tab {
  key: string;
  label: string;
  content: ReactNode;
}

interface TabsProps {
  /** What the tabs are of, for screen readers. */
  label: string;
  tabs: readonly Tab[];
  current: string;
  onPick: (key: string) => void;
}

/** One panel at a time, picked by its tab. The arrows, Home and End move between tabs, as in the WAI-ARIA tabs pattern. */
export function Tabs({ label, tabs, current, onPick }: TabsProps) {
  const id = useId();
  const list = useRef<HTMLDivElement>(null);
  const open = tabs.find((tab) => tab.key === current) ?? tabs[0];
  // When the row scrolls, the open tab is always in view.
  useEffect(() => {
    list.current?.querySelector(`[data-tab="${open?.key}"]`)?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [open?.key]);
  const pickAt = (at: number) => {
    const tab = tabs[(at + tabs.length) % tabs.length];
    if (!tab) return;
    onPick(tab.key);
    list.current?.querySelector<HTMLButtonElement>(`[data-tab="${tab.key}"]`)?.focus();
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const at = tabs.findIndex((tab) => tab.key === open?.key);
    const moves: Record<string, number> = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: tabs.length - 1 };
    const to = moves[event.key];
    if (to === undefined) return;
    event.preventDefault();
    pickAt(to);
  };
  return (
    <div className="tab-set">
      <div ref={list} className="tab-set__list" role="tablist" aria-label={label} onKeyDown={onKeyDown}>
        {tabs.map((tab) => {
          const isOpen = tab.key === open?.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              className="tab-set__tab"
              id={`${id}-${tab.key}`}
              data-tab={tab.key}
              aria-selected={isOpen}
              aria-controls={`${id}-${tab.key}-panel`}
              tabIndex={isOpen ? 0 : -1}
              onClick={() => onPick(tab.key)}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
      {open && (
        <div className="tab-set__panel" role="tabpanel" id={`${id}-${open.key}-panel`} aria-labelledby={`${id}-${open.key}`}>
          {open.content}
        </div>
      )}
    </div>
  );
}
