import { InfoTip } from "@/shared/components/core";
import { faList, faMobileScreen, faObjectGroup, faSliders, faTableCellsLarge } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { IconButton, Tooltip } from "@sito/ui";
import { Background, BackgroundVariant, ConnectionMode, MarkerType, MiniMap, ReactFlow, useNodesState, useReactFlow } from "@xyflow/react";
import { useEffect, useMemo } from "react";
import { motion, ZoomTools } from "@/features/map";
import { UndoTools } from "@/shared/components";
import { useAwake } from "@/features/screens/hooks/useAwake";
import { WORDS } from "@/lang";
import { useChange } from "@/shared/hooks/useChange";
import { addressOf, goTo, GRID, type Project } from "@/shared/lib";
import { FIT, MINIMAP_IDLE_MS } from "./constants";
import { ScreenNode } from "./ScreenNode";
import type { CardLook, Found, ScreenCard, ScreenWay } from "./types";
import { cardsOf, moveScreens, resetScreens, waysOf } from "./utils";
import { WayEdge } from "./WayEdge";

const NODE_TYPES = { screen: ScreenNode };
const EDGE_TYPES = { way: WayEdge };
/** Held, a click adds a card to those picked; Shift also draws a box around several. */
const MORE_KEYS = ["Shift", "Meta", "Control"];
const LOOKS: readonly (readonly [CardLook, typeof faList])[] = [
  ["simple", faList],
  ["preview", faMobileScreen],
];

interface CanvasProps {
  project: Project;
  look: CardLook;
  selected: string | undefined;
  found: readonly Found[];
  onLook: (look: CardLook) => void;
  /** Nothing: closes the open one. */
  onOpen: (id?: string) => void;
  /** Opens the layout builder; none when look.json can't be read. */
  onLayout: (() => void) | undefined;
  /** Shows or hides what is the same on every screen; none when look.json can't be read. */
  onWhole: (() => void) | undefined;
}

/** The screens on a grid, where they lead, and the tools to look at them. The maker arranges the cards; where each one leads, the game decides. */
export function Canvas({ project, look, selected, found, onLook, onOpen, onLayout, onWhole }: CanvasProps) {
  const flow = useReactFlow<ScreenCard, ScreenWay>();
  const words = WORDS.screens;
  const change = useChange();
  const saved = project.editing.screenPlaces;
  // The minimap goes away when nothing moves for a while, and comes back with the next move.
  const [isMapAwake, wakeMap] = useAwake(MINIMAP_IDLE_MS);
  const cards = useMemo(() => cardsOf(project, look, selected, found), [project, look, selected, found]);
  // React Flow measures each card before showing it: what it measured is kept, and a card being dragged stays in the hand.
  const [nodes, setNodes, onNodesChange] = useNodesState(cards);
  useEffect(() => {
    setNodes((now) =>
      cards.map((card) => {
        const old = now.find(({ id }) => id === card.id);
        return old ? { ...old, ...card, position: old.dragging ? old.position : card.position } : card;
      }),
    );
  }, [cards, setNodes]);
  const ways = useMemo(
    () => waysOf(project.editing.menus, saved, look, selected).map((way) => ({ ...way, markerEnd: { type: MarkerType.ArrowClosed, width: 16, height: 16 } })),
    [project.editing.menus, saved, look, selected],
  );
  // Other sizes: all of it again, once the cards have them.
  useEffect(() => {
    const id = requestAnimationFrame(() => void flow.fitView({ ...FIT, ...motion() }));
    return () => cancelAnimationFrame(id);
  }, [look, flow]);

  return (
    <div className={selected ? "map__canvas screens screens--picked" : "map__canvas screens"}>
      <ReactFlow<ScreenCard, ScreenWay>
        aria-label={words.label}
        nodes={nodes}
        onNodesChange={onNodesChange}
        edges={ways}
        nodeTypes={NODE_TYPES}
        edgeTypes={EDGE_TYPES}
        // With Shift, Ctrl or Cmd a click picks one more card to move, and opens nothing.
        onNodeClick={(event, { id }) => {
          if (!event.shiftKey && !event.metaKey && !event.ctrlKey) onOpen(id);
        }}
        // Into what it shows: Explore opens the map.
        onNodeDoubleClick={(_, { data: { screen } }) => {
          const inside = screen.things?.[0];
          if (inside) goTo(addressOf(inside));
        }}
        onNodeDragStop={(_, __, moved) => void change([moveScreens(saved, look, moved)], words.moved)}
        onPaneClick={() => onOpen()}
        onMove={wakeMap}
        onNodeDrag={wakeMap}
        selectNodesOnDrag={false}
        nodeDragThreshold={4}
        snapToGrid
        snapGrid={[GRID, GRID]}
        nodesConnectable={false}
        edgesFocusable={false}
        connectionMode={ConnectionMode.Loose}
        deleteKeyCode={null}
        multiSelectionKeyCode={MORE_KEYS}
        selectionKeyCode="Shift"
        minZoom={0.2}
        maxZoom={2}
        fitView
        fitViewOptions={FIT}
      >
        <Background variant={BackgroundVariant.Dots} gap={GRID} size={1.5} />
        <MiniMap className={isMapAwake ? "screens__minimap" : "screens__minimap screens__minimap--asleep"} position="top-right" ariaLabel={words.minimap} pannable zoomable nodeClassName={({ className }) => className ?? ""} />
      </ReactFlow>
      <div className="toolbar" role="toolbar" aria-label={words.view}>
        {LOOKS.map(([one, icon]) => (
          <Tooltip key={one} label={words[one]}>
            <IconButton aria-label={words[one]} aria-pressed={look === one} variant={look === one ? "submit" : undefined} color={look === one ? "primary" : undefined} icon={<FontAwesomeIcon icon={icon} />} onClick={() => onLook(one)} />
          </Tooltip>
        ))}
        {onLayout && (
          <Tooltip label={words.layout}>
            <IconButton aria-label={words.layout} icon={<FontAwesomeIcon icon={faObjectGroup} />} onClick={onLayout} />
          </Tooltip>
        )}
        {onWhole && (
          <Tooltip label={words.whole}>
            <IconButton aria-label={words.whole} icon={<FontAwesomeIcon icon={faSliders} />} onClick={onWhole} />
          </Tooltip>
        )}
        {saved !== null && Object.keys(saved).length > 0 && (
          <Tooltip label={words.reset}>
            <IconButton aria-label={words.reset} icon={<FontAwesomeIcon icon={faTableCellsLarge} />} onClick={() => void change([resetScreens(saved)], words.wasReset, { tell: true })} />
          </Tooltip>
        )}
        <UndoTools />
        <ZoomTools fit={FIT} />
      </div>
      {selected === undefined && <div className="map__help"><InfoTip text={words.help} /></div>}
    </div>
  );
}
