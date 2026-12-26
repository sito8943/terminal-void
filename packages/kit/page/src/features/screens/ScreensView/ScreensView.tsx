import { ReactFlowProvider } from "@xyflow/react";
import { useMemo, useState, type CSSProperties } from "react";
import { SCREENS } from "@/features/screens/constants";
import { useMenus } from "@/features/screens/hooks/useMenus";
import { addressOf, goTo, type Menus, type Project, type ViewProps } from "@/shared/lib";
import { Canvas } from "./Canvas";
import { ScreenPanel } from "./ScreenPanel";
import { ScreenSearch } from "./ScreenSearch";
import type { CardLook } from "./types";
import { foundIn } from "./utils";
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
  const [search, setSearch] = useState("");
  const { texts, lang } = project.editing;
  const found = useMemo(() => foundIn(texts, search), [texts, search]);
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
      <ScreenSearch search={search} found={found} lang={lang} onSearch={setSearch} onOpen={open} />
      <Canvas project={project} look={look} selected={selected} found={found} onLook={setLook} onOpen={open} onWhole={menus ? toggleWhole : undefined} />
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
