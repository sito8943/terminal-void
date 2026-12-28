import { InfoTip } from "@/shared/components/core";
import { Background, BackgroundVariant, ConnectionMode, ReactFlow, useNodesState, useReactFlow, useStore, type OnConnectEnd, type OnNodesChange } from "@xyflow/react";
import { useEffect, useEffectEvent, useMemo, useRef } from "react";
import type { MapActions } from "@/features/map/hooks/useMap";
import { WORDS } from "@/lang";
import { COLUMN, GRID, nameIn, placesOf, snap, type GameMap, type Project } from "@/shared/lib";
import { CARD_HEIGHT, CARD_WIDTH, FIT, TOOLBAR_HEIGHT } from "./constants";
import { RoomNode } from "./RoomNode";
import { Toolbar } from "./Toolbar";
import type { Draft, RoomCard, Way } from "./types";
import { cardsOf, motion, toneOf, waysOf } from "./utils";

const NODE_TYPES = { room: RoomNode };

interface CanvasProps {
  project: Project;
  map: GameMap;
  selected: string | undefined;
  actions: MapActions;
  /** Nothing: closes the open one. */
  onOpen: (id?: string) => void;
  onNew: (draft: Draft) => void;
  onDelete: (id: string) => void;
}

export function Canvas({ project, map, selected, actions, onOpen, onNew, onDelete }: CanvasProps) {
  const flow = useReactFlow<RoomCard, Way>();
  const box = useRef<HTMLDivElement>(null);
  const cards = useMemo(() => cardsOf(project, map, selected), [project, map, selected]);
  const [nodes, setNodes, onNodesChange] = useNodesState(cards);
  // What was measured of each card is kept, so they don't blink; a card being dragged stays in the hand.
  useEffect(() => {
    setNodes((now) =>
      cards.map((card) => {
        const old = now.find(({ id }) => id === card.id);
        return old ? { ...old, ...card, position: old.dragging ? old.position : card.position } : card;
      }),
    );
  }, [cards, setNodes]);
  const ways = useMemo(() => waysOf(map, nodes), [map, nodes]);

  const onChange: OnNodesChange<RoomCard> = (changes) => {
    onNodesChange(changes);
    // With the mouse and with the keyboard.
    const chosen = changes.find((change) => change.type === "select" && change.selected);
    if (chosen?.type === "select") onOpen(chosen.id);
  };

  const center = (id: string, zoom: number) => {
    const [x, y] = placesOf(map)[id] ?? [0, 0];
    void flow.setCenter(x + CARD_WIDTH / 2, y + CARD_HEIGHT / 2, { ...motion(), zoom });
  };

  // The form takes room from the map: the card it is about stays in sight, clear of the toolbar.
  const showOpen = useEffectEvent(() => {
    const place = selected && placesOf(map)[selected];
    const area = box.current?.getBoundingClientRect();
    if (!place || !area || !flow.viewportInitialized) return;
    const start = flow.flowToScreenPosition({ x: place[0], y: place[1] });
    const end = flow.flowToScreenPosition({ x: place[0] + CARD_WIDTH, y: place[1] + CARD_HEIGHT * 1.5 });
    const isInSight = start.x >= area.left && start.y >= area.top && end.x <= area.right && end.y <= area.bottom - TOOLBAR_HEIGHT;
    if (!isInSight) center(selected, Math.max(flow.getZoom(), 0.6));
  });
  // Again when the map has its new size: the form comes with the card, and takes part of it.
  const width = useStore((state) => state.width);
  const height = useStore((state) => state.height);
  useEffect(() => showOpen(), [selected, width, height]);

  /** A path dropped on an empty place asks for the room it leads to. */
  const onConnectEnd: OnConnectEnd = (event, { fromNode, toNode }) => {
    if (!fromNode || toNode) return;
    const { clientX, clientY } = "changedTouches" in event ? (event.changedTouches[0] ?? { clientX: 0, clientY: 0 }) : event;
    const { x, y } = flow.screenToFlowPosition({ x: clientX, y: clientY });
    onNew({ from: fromNode.id, at: [x - CARD_WIDTH / 2, y - CARD_HEIGHT / 2] });
  };

  const addRoom = () => {
    const from = selected && placesOf(map)[selected];
    if (from) {
      // The first free place at its right.
      const taken = Object.values(placesOf(map));
      const at: [number, number] = [from[0] + COLUMN, from[1]];
      while (taken.some(([x, y]) => Math.abs(x - at[0]) < CARD_WIDTH && Math.abs(y - at[1]) < CARD_HEIGHT * 1.5)) at[1] += CARD_HEIGHT * 2;
      return onNew({ from: selected, at });
    }
    const { left = 0, top = 0, width: boxWidth = 0, height: boxHeight = 0 } = box.current?.getBoundingClientRect() ?? {};
    const { x, y } = flow.screenToFlowPosition({ x: left + boxWidth / 2, y: top + boxHeight / 2 });
    onNew({ from: undefined, at: [x, y] });
  };

  return (
    <div ref={box} className="map__canvas">
      <ReactFlow<RoomCard, Way>
        aria-label={WORDS.map.label}
        nodes={nodes}
        edges={ways}
        nodeTypes={NODE_TYPES}
        onNodesChange={onChange}
        onNodeDragStop={(_, __, moved) => void actions.move(Object.fromEntries(moved.map(({ id, position }) => [id, snap([position.x, position.y])])))}
        onPaneClick={() => onOpen()}
        onConnect={({ source, target }) => void actions.connect(source, target)}
        onConnectEnd={onConnectEnd}
        // Nothing goes until its file says so: the page follows what was saved.
        onBeforeDelete={async ({ nodes: rooms, edges }) => {
          const room = rooms[0];
          if (room) {
            if (room.id !== map.startRoom) onDelete(room.id);
          } else for (const { source, target } of edges) await actions.disconnect(source, target);
          return false;
        }}
        deleteKeyCode={["Delete", "Backspace"]}
        multiSelectionKeyCode={null}
        selectionKeyCode={null}
        connectionMode={ConnectionMode.Loose}
        connectionRadius={40}
        selectNodesOnDrag={false}
        nodeDragThreshold={4}
        snapToGrid
        snapGrid={[GRID, GRID]}
        minZoom={0.2}
        maxZoom={2}
        fitView
        fitViewOptions={FIT}
      >
        <Background variant={BackgroundVariant.Dots} gap={GRID} size={1.5} />
      </ReactFlow>
      <ul className="map__areas">
        {map.areas.map((area) => (
          <li key={area} className={`tone-${toneOf(map, area)}`}>
            <span className="dot" />
            {nameIn(project.editing.texts, project.editing.lang, "areas", area)}
          </li>
        ))}
      </ul>
      <Toolbar
        rooms={Object.keys(map.rooms).map((id) => [id, actions.nameOf(id)] as const)}
        onAdd={addRoom}
        onGoTo={(id) => {
          onOpen(id);
          center(id, Math.max(flow.getZoom(), 1));
        }}
      />
      {selected === undefined && <div className="map__help"><InfoTip text={WORDS.map.help} /></div>}
    </div>
  );
}
