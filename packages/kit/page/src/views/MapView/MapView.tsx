import { EmptyState } from "@sito/ui";
import { ReactFlowProvider } from "@xyflow/react";
import { useMemo, useState } from "react";
import { ConfirmDialog } from "../../components";
import { addressOf, useMap } from "../../hooks";
import { WORDS } from "../../lang";
import { mapOf, type GameMap, type Project, type ViewProps } from "../../lib";
import { Canvas } from "./Canvas";
import { NewRoomDialog } from "./NewRoomDialog";
import { RoomPanel } from "./RoomPanel";
import type { Draft } from "./types";

const open = (id?: string) => {
  window.location.hash = addressOf("map", id);
};

function Editor({ project, map, selected }: { project: Project; map: GameMap; selected: string | undefined }) {
  const actions = useMap(project, map);
  const [draft, setDraft] = useState<Draft>();
  const [deleting, setDeleting] = useState<string>();
  const words = WORDS.map;

  const remove = async () => {
    if (deleting === undefined) return;
    setDeleting(undefined);
    if ((await actions.remove(deleting)) && deleting === selected) open();
  };

  return (
    <div className="map">
      <Canvas project={project} map={map} selected={selected} actions={actions} onOpen={open} onNew={setDraft} onDelete={setDeleting} />
      {selected !== undefined && <RoomPanel key={selected} id={selected} project={project} map={map} actions={actions} onClose={() => open()} onDelete={() => setDeleting(selected)} />}
      {draft && (
        <NewRoomDialog
          draft={draft}
          project={project}
          map={map}
          actions={actions}
          onClose={() => setDraft(undefined)}
          onAdded={(id) => {
            setDraft(undefined);
            open(id);
          }}
        />
      )}
      {deleting !== undefined && (
        <ConfirmDialog
          title={WORDS.deleteTitle(actions.nameOf(deleting))}
          confirmText={words.delete}
          cancelText={WORDS.cancel}
          closeLabel={WORDS.close}
          onConfirm={() => void remove()}
          onCancel={() => setDeleting(undefined)}
        >
          {words.deleteText}
        </ConfirmDialog>
      )}
    </div>
  );
}

/** The rooms of the game as cards, the ways between them as lines, and the open one's form at the side. */
export function MapView({ project, item }: ViewProps) {
  const { data, places } = project.editing;
  const map = useMemo(() => mapOf({ data, places }), [data, places]);
  if (!map) return <EmptyState title={WORDS.map.broken} />;
  return (
    <ReactFlowProvider>
      <Editor project={project} map={map} selected={item !== undefined && Object.hasOwn(map.rooms, item) ? item : undefined} />
    </ReactFlowProvider>
  );
}
