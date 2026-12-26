import { faList, faMobileScreen, faSliders } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { IconButton, Tooltip } from "@sito/ui";
import { Background, BackgroundVariant, ConnectionMode, MarkerType, ReactFlow, useNodesState, useReactFlow } from "@xyflow/react";
import { useEffect, useMemo } from "react";
import { motion, ZoomTools } from "@/features/map";
import { WORDS } from "@/lang";
import { addressOf, goTo, GRID, type Project } from "@/shared/lib";
import { FIT } from "./constants";
import { ScreenNode } from "./ScreenNode";
import type { CardLook, Found, ScreenCard, ScreenWay } from "./types";
import { cardsOf, waysOf } from "./utils";
import { WayEdge } from "./WayEdge";

const NODE_TYPES = { screen: ScreenNode };
const EDGE_TYPES = { way: WayEdge };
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
  /** Shows or hides what is the same on every screen; none when look.json can't be read. */
  onWhole: (() => void) | undefined;
}

/** The screens on a grid, where they lead, and the tools to look at them. Nothing here moves: the game decides. */
export function Canvas({ project, look, selected, found, onLook, onOpen, onWhole }: CanvasProps) {
  const flow = useReactFlow<ScreenCard, ScreenWay>();
  const words = WORDS.screens;
  const cards = useMemo(() => cardsOf(project, look, selected, found), [project, look, selected, found]);
  // React Flow measures each card before showing it: what it measured is kept.
  const [nodes, setNodes, onNodesChange] = useNodesState(cards);
  useEffect(() => {
    setNodes((now) => cards.map((card) => ({ ...now.find(({ id }) => id === card.id), ...card })));
  }, [cards, setNodes]);
  const ways = useMemo(
    () => waysOf(project.editing.menus, look, selected).map((way) => ({ ...way, markerEnd: { type: MarkerType.ArrowClosed, width: 16, height: 16 } })),
    [project.editing.menus, look, selected],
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
        onNodeClick={(_, { id }) => onOpen(id)}
        // Into what it shows: Explore opens the map.
        onNodeDoubleClick={(_, { data: { screen } }) => {
          const inside = screen.things?.[0];
          if (inside) goTo(addressOf(inside));
        }}
        onPaneClick={() => onOpen()}
        nodesDraggable={false}
        nodesConnectable={false}
        edgesFocusable={false}
        connectionMode={ConnectionMode.Loose}
        deleteKeyCode={null}
        multiSelectionKeyCode={null}
        selectionKeyCode={null}
        minZoom={0.2}
        maxZoom={2}
        fitView
        fitViewOptions={FIT}
      >
        <Background variant={BackgroundVariant.Dots} gap={GRID} size={1.5} />
      </ReactFlow>
      <div className="toolbar" role="toolbar" aria-label={words.view}>
        {LOOKS.map(([one, icon]) => (
          <Tooltip key={one} label={words[one]}>
            <IconButton aria-label={words[one]} aria-pressed={look === one} variant={look === one ? "submit" : undefined} color={look === one ? "primary" : undefined} icon={<FontAwesomeIcon icon={icon} />} onClick={() => onLook(one)} />
          </Tooltip>
        ))}
        {onWhole && (
          <Tooltip label={words.whole}>
            <IconButton aria-label={words.whole} icon={<FontAwesomeIcon icon={faSliders} />} onClick={onWhole} />
          </Tooltip>
        )}
        <ZoomTools fit={FIT} />
      </div>
      {selected === undefined && <p className="map__help hint">{words.help}</p>}
    </div>
  );
}
