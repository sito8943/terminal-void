import { WORDS } from "@/lang";
import { exitsOf, nameIn, type GameMap, type Project } from "@/shared/lib";

interface RoomRowsProps {
  rooms: readonly string[];
  project: Project;
  map: GameMap;
  onOpen: (room: string) => void;
}

/** Rooms in lines, with what is in each one; a click opens it. */
export function RoomRows({ rooms, project, map, onOpen }: RoomRowsProps) {
  const { texts, lang } = project.editing;
  const name = (table: string, id: string) => nameIn(texts, lang, table, id);
  return (
    <ul className="room-rows">
      {rooms.map((room) => {
        const { feature, boss } = map.rooms[room] ?? {};
        const paths = exitsOf(map, room).length;
        return (
          <li key={room}>
            <button type="button" className="room-row" onClick={() => onOpen(room)}>
              <span className="room-row__name">{name("rooms", room)}</span>
              <span className="room-row__facts">
                {map.startRoom === room && <span className="room-row__badge room-row__badge--start">{WORDS.map.start}</span>}
                {boss && <span className="room-row__badge room-row__badge--boss">{name("enemies", boss)}</span>}
                {feature && <span className="room-row__badge">{name("features", feature)}</span>}
                <span className={paths === 0 ? "room-row__paths room-row__paths--none" : "room-row__paths"}>{WORDS.things.scenario.paths(paths)}</span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
