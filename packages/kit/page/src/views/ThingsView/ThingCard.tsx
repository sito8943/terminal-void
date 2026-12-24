import { Count } from "../../components";
import { addressOf } from "../../hooks";
import type { ThingTable } from "../../lib";

interface ThingCardProps {
  table: ThingTable;
  id: string;
  name: string;
  facts: readonly string[];
  badges: readonly string[];
  /** The address of its picture. */
  picture: string | undefined;
  problems: number;
  isOpen: boolean;
}

export function ThingCard({ table, id, name, facts, badges, picture, problems, isOpen }: ThingCardProps) {
  return (
    <a className="thing" href={addressOf(table, id)} aria-current={isOpen ? "true" : undefined} data-id={id}>
      {(table === "enemies" || picture) && <span className="thing__picture">{picture && <img src={picture} alt="" loading="lazy" />}</span>}
      <span className="thing__text">
        <strong className="thing__name">
          {name}
          <Count of={problems} />
        </strong>
        {facts.map((fact) => (
          <span key={fact} className="thing__fact">
            {fact}
          </span>
        ))}
        {badges.map((badge) => (
          <span key={badge} className="thing__badge">
            {badge}
          </span>
        ))}
      </span>
    </a>
  );
}
