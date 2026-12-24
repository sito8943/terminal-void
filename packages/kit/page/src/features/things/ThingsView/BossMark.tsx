import { faSkull } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { WORDS } from "@/lang";

/** A boss stands out: the red skull of the map, and its word. */
export function BossMark() {
  return (
    <span className="thing__badge thing__badge--boss">
      <FontAwesomeIcon icon={faSkull} aria-hidden="true" />
      {WORDS.things.badges.boss}
    </span>
  );
}
