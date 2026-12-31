import { faArrowDown, faArrowUp, faXmark } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { IconButton } from "@sito/ui";
import type { ReactNode } from "react";
import { WORDS } from "@/lang";

interface OrderedRowsProps {
  /** `name` is what the buttons of its row are about. */
  rows: readonly { key: string; name: string; content: ReactNode }[];
  removeLabel: (name: string) => string;
  onMove: (index: number, to: number) => void;
  onRemove: (index: number) => void;
}

/** Rows whose order counts: each one moves up or down, or goes. */
export function OrderedRows({ rows, removeLabel, onMove, onRemove }: OrderedRowsProps) {
  const words = WORDS.things.quest;
  if (rows.length === 0) return null;
  return (
    <ol className="ordered">
      {rows.map(({ key, name, content }, index) => (
        <li key={key} className="ordered__row">
          <div className="ordered__content">{content}</div>
          <span className="ordered__tools">
            <IconButton size="sm" aria-label={words.up(name)} title={words.up(name)} disabled={index === 0} icon={<FontAwesomeIcon icon={faArrowUp} />} onClick={() => onMove(index, index - 1)} />
            <IconButton size="sm" aria-label={words.down(name)} title={words.down(name)} disabled={index === rows.length - 1} icon={<FontAwesomeIcon icon={faArrowDown} />} onClick={() => onMove(index, index + 1)} />
            <IconButton size="sm" aria-label={removeLabel(name)} title={removeLabel(name)} icon={<FontAwesomeIcon icon={faXmark} />} onClick={() => onRemove(index)} />
          </span>
        </li>
      ))}
    </ol>
  );
}
