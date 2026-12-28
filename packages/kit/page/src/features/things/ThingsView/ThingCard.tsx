import { faCircleCheck } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Count, Link } from "@/shared/components";
import { WORDS } from "@/lang";
import { addressOf, type ThingTable } from "@/shared/lib";
import { BossMark } from "./BossMark";
import { PICTURE_TABLES } from "./utils";
import type { ThingShape } from "./types";

interface ThingCardProps {
  table: ThingTable;
  shape: ThingShape;
  id: string;
  name: string;
  facts: readonly string[];
  badges: readonly string[];
  isBoss: boolean;
  /** The address of its picture. */
  picture: string | undefined;
  problems: number;
  isOpen: boolean;
  /** Given, a click calls it instead of opening its page. */
  onOpen?: () => void;
  /** Picked to do something to several at once; undefined when nothing is being picked. */
  isPicked?: boolean;
}

export function ThingCard({ table, shape, id, name, facts, badges, isBoss, picture, problems, isOpen, onOpen, isPicked }: ThingCardProps) {
  // Things that can have a picture keep its place, with the first letter until there is one; other rows show none.
  const hasPlace = shape !== "row" || picture !== undefined || PICTURE_TABLES.includes(table);
  return (
    <Link
      className={`thing thing--${shape}${isPicked ? " thing--picked" : ""}`}
      href={addressOf(table, id)}
      aria-current={isOpen ? "true" : undefined}
      data-id={id}
      onClick={
        onOpen &&
        ((event) => {
          // With a key, the browser still opens its page elsewhere.
          if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          onOpen();
        })
      }
    >
      <span className="thing__head">
        <strong className="thing__name">
          {isPicked && <FontAwesomeIcon className="thing__pick" icon={faCircleCheck} aria-label={WORDS.things.picked} />}
          {name}
          <Count of={problems} />
        </strong>
      </span>
      {hasPlace && (
        <span className="thing__picture" aria-hidden="true">
          {picture ? <img src={picture} alt="" loading="lazy" /> : name.charAt(0).toUpperCase()}
        </span>
      )}
      {(facts.length > 0 || badges.length > 0 || isBoss) && (
        <span className="thing__facts">
          {(badges.length > 0 || isBoss) && (
            <span className="thing__badges">
              {badges.map((badge) => (
                <span key={badge} className="thing__badge">
                  {badge}
                </span>
              ))}
              {isBoss && <BossMark />}
            </span>
          )}
          {facts.map((fact) => (
            <span key={fact} className="thing__fact">
              {fact}
            </span>
          ))}
        </span>
      )}
    </Link>
  );
}
