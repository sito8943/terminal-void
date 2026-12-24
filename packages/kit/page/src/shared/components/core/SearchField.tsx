import { faMagnifyingGlass } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

interface SearchFieldProps {
  value: string;
  /** Its name, also shown while nothing is written. */
  label: string;
  onChange: (value: string) => void;
}

export function SearchField({ value, label, onChange }: SearchFieldProps) {
  return (
    <div className="search">
      <FontAwesomeIcon className="search__icon" icon={faMagnifyingGlass} />
      <input className="control search__control" type="search" value={value} placeholder={label} aria-label={label} onChange={(event) => onChange(event.target.value)} />
    </div>
  );
}
