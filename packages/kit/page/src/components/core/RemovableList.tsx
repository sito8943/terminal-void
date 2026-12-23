import { faXmark } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { IconButton } from "@sito/ui";

interface RemovableListProps {
  /** The same one can be there more than once. */
  items: readonly { id: string; name: string }[];
  removeLabel: (name: string) => string;
  onRemove: (id: string, index: number) => void;
}

export function RemovableList({ items, removeLabel, onRemove }: RemovableListProps) {
  if (items.length === 0) return null;
  return (
    <ul className="removable">
      {items.map(({ id, name }, index) => (
        <li key={`${id} ${index}`} className="removable__item">
          {name}
          <IconButton size="sm" aria-label={removeLabel(name)} icon={<FontAwesomeIcon icon={faXmark} />} onClick={() => onRemove(id, index)} />
        </li>
      ))}
    </ul>
  );
}
