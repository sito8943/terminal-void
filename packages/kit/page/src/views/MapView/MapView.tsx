import { Dialog, DialogActions, EmptyState } from "@sito/ui";
import { ReactFlowProvider } from "@xyflow/react";
import { useState } from "react";
import { addressOf, useMap } from "../../hooks";
import { WORDS } from "../../lang";
import type { GameMap, Project, ViewProps } from "../../lib";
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
        <Dialog open title={words.deleteTitle(actions.nameOf(deleting))} closeLabel={WORDS.close} onClose={() => setDeleting(undefined)}>
          <p>{words.deleteText}</p>
          <DialogActions primaryText={words.delete} primaryProps={{ color: "error" }} onPrimaryClick={() => void remove()} cancelText={words.cancel} onCancel={() => setDeleting(undefined)} alignEnd />
        </Dialog>
      )}
    </div>
  );
}

/** The rooms of the game as cards, the ways between them as lines, and the open one's form at the side. */
export function MapView({ project, item }: ViewProps) {
  const { map } = project.editing;
  if (!map) return <EmptyState title={WORDS.map.broken} />;
  return (
    <ReactFlowProvider>
      <Editor project={project} map={map} selected={item !== undefined && Object.hasOwn(map.rooms, item) ? item : undefined} />
    </ReactFlowProvider>
  );
}
