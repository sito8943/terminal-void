import { ReactFlowProvider } from "@xyflow/react";
import { useMemo, useState } from "react";
import { SCREENS } from "@/features/screens/constants";
import { useMenus } from "@/features/screens/hooks/useMenus";
import { ScreenBuilder } from "@/features/screens/ScreenBuilder";
import { colorsOf } from "@/features/screens/utils";
import { addressOf, goTo, type Menus, type Project, type ViewProps } from "@/shared/lib";
import { Canvas } from "./Canvas";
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
  // A screen open takes the place of the map; the map comes back when it closes.
  if (screen) return <ScreenBuilder key={screen.id} screen={screen} project={project} menus={menus} actions={actions} onBack={() => open()} />;
  return (
    <div className="map" style={colorsOf(menus?.colors)}>
      <ScreenSearch search={search} found={found} lang={lang} onSearch={setSearch} onOpen={open} />
      <Canvas project={project} look={look} selected={selected} found={found} onLook={setLook} onOpen={open} onWhole={menus ? () => setWholeOpen((was) => !was) : undefined} />
      {menus && isWholeOpen && <WholePanel menus={menus} actions={actions} problems={project.problems} onClose={() => setWholeOpen(false)} />}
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
