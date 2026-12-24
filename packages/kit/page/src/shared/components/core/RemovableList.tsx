import { faXmark } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { IconButton } from "@sito/ui";
import type { ReactNode } from "react";

interface RemovableListProps {
  /** The same one can be there more than once. */
  items: readonly { id: string; name: string; /** Something about it that can be changed there. */ field?: ReactNode }[];
  removeLabel: (name: string) => string;
  onRemove: (id: string, index: number) => void;
}

export function RemovableList({ items, removeLabel, onRemove }: RemovableListProps) {
  if (items.length === 0) return null;
  return (
    <ul className="removable">
      {items.map(({ id, name, field }, index) => (
        <li key={`${id} ${index}`} className="removable__item">
          <span className="removable__name">{name}</span>
          {field}
          <IconButton size="sm" aria-label={removeLabel(name)} icon={<FontAwesomeIcon icon={faXmark} />} onClick={() => onRemove(id, index)} />
        </li>
      ))}
    </ul>
  );
}
