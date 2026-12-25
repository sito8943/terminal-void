import { faGripVertical, faTrash } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { IconButton } from "@sito/ui";
import { useDrag } from "@use-gesture/react";
import { useRef, useState, type CSSProperties } from "react";
import { WORDS } from "@/lang";
import { exitsOf, nameIn, type GameMap, type Project } from "@/shared/lib";

interface RoomRowsProps {
  rooms: readonly string[];
  project: Project;
  map: GameMap;
  onOpen: (room: string) => void;
  /** To be at `index` of the list once moved. */
  onMove: (room: string, index: number) => void;
  onDelete: (room: string) => void;
}

/** Where a dragged room is, and where it would land. */
interface Dragging {
  room: string;
  y: number;
  to: number;
}

const clamp = (value: number, last: number) => Math.min(Math.max(value, 0), last);

/** Rooms in lines, with what is in each one: a click opens it, the grip moves it (drag, or ↑ ↓), the bin deletes it. */
export function RoomRows({ rooms, project, map, onOpen, onMove, onDelete }: RoomRowsProps) {
  const { texts, lang } = project.editing;
  const words = WORDS.things.scenario;
  const name = (table: string, id: string) => nameIn(texts, lang, table, id);
  const [dragging, setDragging] = useState<Dragging>();
  // The height of a line and the gap under it, measured when a drag starts.
  const step = useRef(0);

  const bind = useDrag(
    ({ args: [room], first, active, movement: [, y], event }) => {
      const from = rooms.indexOf(room as string);
      if (first && event.target instanceof Element) {
        const line = event.target.closest("li");
        step.current = line ? line.getBoundingClientRect().height + Number.parseFloat(getComputedStyle(line.parentElement ?? line).rowGap || "0") : 0;
      }
      const to = step.current > 0 ? clamp(Math.round(from + y / step.current), rooms.length - 1) : from;
      if (active) return setDragging({ room: room as string, y, to });
      setDragging(undefined);
      if (to !== from) onMove(room as string, to);
    },
    { axis: "y", filterTaps: true, pointer: { keys: false } },
  );

  // The others make room for it.
  const styleOf = (room: string, index: number): CSSProperties | undefined => {
    if (!dragging) return undefined;
    if (room === dragging.room) return { translate: `0 ${dragging.y}px`, zIndex: 1 };
    const from = rooms.indexOf(dragging.room);
    if (from < dragging.to && index > from && index <= dragging.to) return { translate: `0 ${-step.current}px` };
    if (dragging.to < from && index >= dragging.to && index < from) return { translate: `0 ${step.current}px` };
    return undefined;
  };

  return (
    <ul className={dragging ? "room-rows room-rows--dragging" : "room-rows"}>
      {rooms.map((room, index) => {
        const { feature, boss } = map.rooms[room] ?? {};
        const paths = exitsOf(map, room).length;
        const isStart = map.startRoom === room;
        return (
          <li key={room} className={room === dragging?.room ? "room-line room-line--dragged" : "room-line"} style={styleOf(room, index)}>
            <button
              type="button"
              className="room-line__grip"
              aria-label={words.moveRoom(name("rooms", room))}
              {...bind(room)}
              onKeyDown={(event) => {
                const by = { ArrowUp: -1, ArrowDown: 1 }[event.key];
                if (by === undefined) return;
                event.preventDefault();
                const to = clamp(index + by, rooms.length - 1);
                if (to !== index) onMove(room, to);
              }}
            >
              <FontAwesomeIcon icon={faGripVertical} />
            </button>
            <button type="button" className="room-row" onClick={() => onOpen(room)}>
              <span className="room-row__name">{name("rooms", room)}</span>
              <span className="room-row__facts">
                {isStart && <span className="room-row__badge room-row__badge--start">{WORDS.map.start}</span>}
                {boss && <span className="room-row__badge room-row__badge--boss">{name("enemies", boss)}</span>}
                {feature && <span className="room-row__badge">{name("features", feature)}</span>}
                <span className={paths === 0 ? "room-row__paths room-row__paths--none" : "room-row__paths"}>{words.paths(paths)}</span>
              </span>
            </button>
            {/* The game needs a room to start in: that one can't go. */}
            {isStart ? <span /> : <IconButton size="sm" color="error" aria-label={words.deleteRoom(name("rooms", room))} title={words.deleteRoom(name("rooms", room))} icon={<FontAwesomeIcon icon={faTrash} />} onClick={() => onDelete(room)} />}
          </li>
        );
      })}
    </ul>
  );
}
