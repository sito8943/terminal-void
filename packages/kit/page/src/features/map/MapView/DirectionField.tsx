import type { Direction } from "@terminal-void/engine";
import { WORDS } from "@/lang";
import { SelectField } from "@/shared/components/core";
import { directionOptions } from "./utils";

interface DirectionFieldProps {
  /** The room the path goes to, and its name. */
  to: string;
  name: string;
  /** The ones of the room the path leaves from. */
  directions: Readonly<Record<string, Direction>>;
  roomName: (id: string) => string;
  onChange: (direction: Direction | null) => void;
}

/** The way one path goes. One path per direction: those another path has can't be picked. */
export function DirectionField({ to, name, directions, roomName, onChange }: DirectionFieldProps) {
  return (
    <SelectField
      label={WORDS.map.directionTo(name)}
      isLabelHidden
      data-key={`direction-${to}`}
      value={directions[to] ?? ""}
      options={directionOptions(directions, to, roomName)}
      onChange={(direction) => onChange((direction || null) as Direction | null)}
    />
  );
}
