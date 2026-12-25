import { faTrash } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Button, Dialog } from "@sito/ui";
import { RoomFields } from "@/features/map";
import { CLOSE_ICON, Link } from "@/shared/components";
import type { ThingActions } from "@/features/things/hooks/useThings";
import { WORDS } from "@/lang";
import { addressOf, connect, disconnect, nameIn, setInRoom, startIn, type GameMap, type Project } from "@/shared/lib";

interface RoomDialogProps {
  room: string;
  /** The scenario whose page it opened from: its changes are said to be in it. */
  scenario: string;
  /** The thing whose page it is on, which the change is said to be of: the scenario unless said. */
  owner?: string;
  project: Project;
  map: GameMap;
  actions: ThingActions;
  onClose: () => void;
  onDelete: () => void;
}

/** One room, as the map's panel has it, over a scenario's page. */
export function RoomDialog({ room, scenario, owner = scenario, project, map, actions, onClose, onDelete }: RoomDialogProps) {
  const { texts, lang } = project.editing;
  const words = WORDS.map;
  const isStart = map.startRoom === room;
  const run = (edits: Parameters<ThingActions["run"]>[1]) => void actions.run(owner, edits, WORDS.things.scenario.rooms);
  return (
    <Dialog open title={nameIn(texts, lang, "rooms", room)} closeLabel={WORDS.close} closeIcon={CLOSE_ICON} onClose={onClose}>
      <div className="form">
        <code className="hint">{room}</code>
        <RoomFields
          id={room}
          project={project}
          map={map}
          onSet={(key, value) => run(setInRoom(map, room, key, value))}
          onConnect={(to) => run(connect(map, room, to))}
          onDisconnect={(to) => run(disconnect(map, room, to))}
        />
      </div>
      <div className="sito-ui-dialog-actions room-dialog__actions">
        {/* The game needs a room to start in: that one can't go. */}
        {!isStart && (
          <>
            <Button variant="outlined" color="error" onClick={onDelete}>
              <FontAwesomeIcon icon={faTrash} />
              {words.delete}
            </Button>
            <Button variant="outlined" onClick={() => run(startIn(map, room))}>
              {words.makeStart}
            </Button>
          </>
        )}
        <Link className="link room-dialog__map" href={addressOf("map", room)}>
          {WORDS.things.scenario.seeInMap}
        </Link>
        <Button color="primary" variant="submit" onClick={onClose}>
          {WORDS.things.scenario.done}
        </Button>
      </div>
    </Dialog>
  );
}
