import { faTrash } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Button } from "@sito/ui";
import { SidePanel } from "@/shared/components";
import type { MapActions } from "@/features/map/hooks/useMap";
import { WORDS } from "@/lang";
import type { GameMap, Project } from "@/shared/lib";
import { RoomFields } from "./RoomFields";

interface RoomPanelProps {
  id: string;
  project: Project;
  map: GameMap;
  actions: MapActions;
  onClose: () => void;
  onDelete: () => void;
}

/** Everything about one room, next to the map. */
export function RoomPanel({ id, project, map, actions, onClose, onDelete }: RoomPanelProps) {
  const words = WORDS.map;
  if (!map.rooms[id]) return null;
  const isStart = map.startRoom === id;
  return (
    <SidePanel
      title={actions.nameOf(id)}
      subtitle={<code className="hint">{id}</code>}
      closeLabel={WORDS.closePanel}
      onClose={onClose}
      footer={
        // The game needs a room to start in: that one can't go.
        !isStart && (
          <>
            <Button variant="outlined" color="error" onClick={onDelete}>
              <FontAwesomeIcon icon={faTrash} />
              {words.delete}
            </Button>
            <Button variant="outlined" onClick={() => void actions.startIn(id)}>
              {words.makeStart}
            </Button>
          </>
        )
      }
    >
      <RoomFields
        id={id}
        project={project}
        map={map}
        onSet={(key, value) => void actions.set(id, key, value)}
        onConnect={(to) => void actions.connect(id, to)}
        onDisconnect={(to) => void actions.disconnect(id, to)}
        onDirection={(to, direction) => void actions.direct(id, to, direction)}
      />
    </SidePanel>
  );
}
