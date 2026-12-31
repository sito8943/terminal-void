import { ReactFlowProvider } from "@xyflow/react";
import { useMemo, useState } from "react";
import { SCREENS } from "@/features/screens/constants";
import { useMenus } from "@/features/screens/hooks/useMenus";
import { LAYOUT_PAGE, LayoutBuilder } from "@/features/screens/LayoutBuilder";
import { colorsOf } from "@/features/screens/utils";
import { addressOf, goTo, type Menus, type Project, type ViewProps } from "@/shared/lib";
import { Canvas } from "./Canvas";
import { ScreenDetail } from "./ScreenDetail";
import { ScreenSearch } from "./ScreenSearch";
import type { CardLook } from "./types";
import { foundIn } from "./utils";
import { WholePanel } from "./WholePanel";

const open = (id?: string) => goTo(addressOf("screens", id));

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
  // A screen open, or the layout, takes the place of the map; the map comes back when it closes.
  if (selected === LAYOUT_PAGE && menus) return <LayoutBuilder project={project} menus={menus} actions={actions} onBack={() => open()} />;
  if (screen) return <ScreenDetail key={screen.id} screen={screen} project={project} actions={menus ? actions : undefined} onBack={() => open()} />;
  return (
    <div className="map" style={colorsOf(menus?.colors)}>
      <ScreenSearch search={search} found={found} lang={lang} onSearch={setSearch} onOpen={open} />
      <Canvas project={project} look={look} selected={selected} found={found} onLook={setLook} onOpen={open} onLayout={menus ? () => open(LAYOUT_PAGE) : undefined} onWhole={menus ? () => setWholeOpen((was) => !was) : undefined} />
      {menus && isWholeOpen && <WholePanel menus={menus} actions={actions} problems={project.problems} onClose={() => setWholeOpen(false)} />}
    </div>
  );
}

/** Every screen of the game on a map, like a storyboard: where each one leads, and what it says. */
export function ScreensView({ project, item }: ViewProps) {
  const selected = item === LAYOUT_PAGE || SCREENS.some(({ id }) => id === item) ? item : undefined;
  return (
    <ReactFlowProvider>
      <Editor project={project} menus={project.editing.menus} selected={selected} />
    </ReactFlowProvider>
  );
}
