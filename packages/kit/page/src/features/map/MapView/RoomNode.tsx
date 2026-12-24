import { faDoorOpen, faMagnifyingGlass, faSkull, type IconDefinition } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Handle, Position, type NodeProps } from "@xyflow/react";
import { memo } from "react";
import { Count } from "@/shared/components";
import type { RoomCard } from "./types";

const ICONS: Record<RoomCard["data"]["things"][number]["kind"], IconDefinition> = { start: faDoorOpen, feature: faMagnifyingGlass, boss: faSkull };
const SIDES = [Position.Top, Position.Right, Position.Bottom, Position.Left];

/** A room on the map. A path can start and end on any of its sides. */
export const RoomNode = memo(function RoomNode({ data: { name, scenario, things, tone, problems }, selected }: NodeProps<RoomCard>) {
  return (
    <div className={`room-card tone-${tone}${selected ? " room-card--open" : ""}`}>
      <strong className="room-card__name">
        <span className="dot" />
        <span className="room-card__title">{name}</span>
        <Count of={problems} />
      </strong>
      <span className="room-card__scenario">{scenario}</span>
      {things.length > 0 && (
        <ul className="room-card__things">
          {things.map(({ kind, name: thing }) => (
            <li key={kind} className={`room-card__thing room-card__thing--${kind}`}>
              <FontAwesomeIcon icon={ICONS[kind]} fixedWidth />
              {thing}
            </li>
          ))}
        </ul>
      )}
      {SIDES.map((side) => (
        <Handle key={side} id={side} type="source" position={side} />
      ))}
    </div>
  );
});
