import { faPlus } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import type { ThingShape } from "./types";

/** The empty card after the others, to add one more. */
export function NewThingCard({ label, shape, onClick }: { label: string; shape: ThingShape; onClick: () => void }) {
  return (
    <button type="button" className={`thing thing--${shape} thing--new`} onClick={onClick}>
      <FontAwesomeIcon icon={faPlus} className="thing__plus" />
      <span>{label}</span>
    </button>
  );
}
