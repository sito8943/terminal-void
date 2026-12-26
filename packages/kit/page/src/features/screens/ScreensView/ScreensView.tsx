import { ReactFlowProvider } from "@xyflow/react";
import { useState, type CSSProperties } from "react";
import { SCREENS } from "@/features/screens/constants";
import { useMenus } from "@/features/screens/hooks/useMenus";
import { addressOf, goTo, type Menus, type Project, type ViewProps } from "@/shared/lib";
import { Canvas } from "./Canvas";
import { ScreenPanel } from "./ScreenPanel";
import type { CardLook } from "./types";
import { WholePanel } from "./WholePanel";

const open = (id?: string) => goTo(addressOf("screens", id));

/** The game's own colors, for the previews. */
const colorsOf = (colors: Record<string, unknown> | undefined) =>
  Object.fromEntries(["bg", "fg", "accent", "story"].flatMap((key) => (typeof colors?.[key] === "string" ? [[`--game-${key}`, colors[key]]] : []))) as CSSProperties;

interface EditorProps {
  project: Project;
  menus: Menus | null;
  selected: string | undefined;
}

function Editor({ project, menus, selected }: EditorProps) {
  const [look, setLook] = useState<CardLook>("simple");
  const [isWholeOpen, setWholeOpen] = useState(true);
  // look.json may be broken: the texts can still be written.
  const actions = useMenus(menus);
  const screen = SCREENS.find(({ id }) => id === selected);
  // With a screen open, it closes it and shows what is the same on all of them.
  const toggleWhole = () => {
    if (screen) open();
    setWholeOpen((was) => screen !== undefined || !was);
  };
  return (
    <div className="map" style={colorsOf(menus?.colors)}>
      <Canvas project={project} look={look} selected={selected} onLook={setLook} onOpen={open} onWhole={menus ? toggleWhole : undefined} />
      {screen ? (
        <ScreenPanel key={screen.id} screen={screen} project={project} actions={menus ? actions : undefined} onClose={() => open()} />
      ) : (
        menus && isWholeOpen && <WholePanel menus={menus} actions={actions} problems={project.problems} onClose={() => setWholeOpen(false)} />
      )}
    </div>
  );
}

/** Every screen of the game on a map, like a storyboard: where each one leads, and what it says. */
export function ScreensView({ project, item }: ViewProps) {
  const selected = SCREENS.some(({ id }) => id === item) ? item : undefined;
  return (
    <ReactFlowProvider>
      <Editor project={project} menus={project.editing.menus} selected={selected} />
    </ReactFlowProvider>
  );
}
