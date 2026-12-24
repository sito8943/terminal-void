import { Count, Link } from "@/shared/components";
import { addressOf, type ThingTable } from "@/shared/lib";
import { BossMark } from "./BossMark";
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
}

export function ThingCard({ table, shape, id, name, facts, badges, isBoss, picture, problems, isOpen }: ThingCardProps) {
  // A row shows a picture only when there is one; the big shapes keep their place, with the first letter until there is.
  const hasPlace = shape !== "row" || picture !== undefined || table === "enemies";
  return (
    <Link className={`thing thing--${shape}`} href={addressOf(table, id)} aria-current={isOpen ? "true" : undefined} data-id={id}>
      <span className="thing__head">
        <strong className="thing__name">
          {name}
          <Count of={problems} />
        </strong>
      </span>
      {hasPlace && (
        <span className="thing__picture" aria-hidden="true">
          {picture ? <img src={picture} alt="" loading="lazy" /> : shape !== "row" && name.charAt(0).toUpperCase()}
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
