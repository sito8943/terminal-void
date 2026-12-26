import { use } from "react";
import { createPortal } from "react-dom";
import { SearchField } from "@/shared/components";
import { placeOf, WORDS } from "@/lang";
import { toField } from "@/shared/lib";
import { TopBarSlot } from "@/shared/providers";
import type { Found } from "./types";
import { nameOf } from "./utils";

interface ScreenSearchProps {
  search: string;
  found: readonly Found[];
  lang: string | null;
  onSearch: (search: string) => void;
  onOpen: (id: string) => void;
}

/** In the top bar: every text of the screens, and the screen each one is on. */
export function ScreenSearch({ search, found, lang, onSearch, onOpen }: ScreenSearchProps) {
  const slot = use(TopBarSlot);
  const words = WORDS.screens;
  if (!slot) return null;
  const isSearching = search.trim() !== "";
  return createPortal(
    <div className="screen-search" onKeyDown={(event) => event.key === "Escape" && onSearch("")}>
      <SearchField label={words.search} value={search} onChange={onSearch} />
      {isSearching && (
        <ul className="screen-search__found" aria-label={words.found(found.length)}>
          {found.length === 0 && <li className="hint">{words.noneFound}</li>}
          {found.slice(0, 30).map(({ screen, row }) => (
            <li key={`${screen} ${row?.path.join(".") ?? ""}`}>
              <button type="button" onClick={() => onOpen(screen)}>
                <span>{row ? toField((lang !== null && row.values[lang]) || Object.values(row.values)[0]) : nameOf(screen)}</span>
                <small>{[nameOf(screen), row && placeOf(row.path).label].filter(Boolean).join(" · ")}</small>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>,
    slot,
  );
}
