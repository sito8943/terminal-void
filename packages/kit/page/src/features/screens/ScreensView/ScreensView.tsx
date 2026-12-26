import { ReactFlowProvider } from "@xyflow/react";
import { useState, type CSSProperties } from "react";
import { SCREENS } from "@/features/screens/constants";
import { addressOf, goTo, type ViewProps } from "@/shared/lib";
import { Canvas } from "./Canvas";
import type { CardLook } from "./types";

const open = (id?: string) => goTo(addressOf("screens", id));

/** The game's own colors, for the previews. */
const colorsOf = (colors: Record<string, unknown> | undefined) =>
  Object.fromEntries(["bg", "fg", "accent", "story"].flatMap((key) => (typeof colors?.[key] === "string" ? [[`--game-${key}`, colors[key]]] : []))) as CSSProperties;

/** Every screen of the game on a map, like a storyboard: where each one leads, and what it says. */
export function ScreensView({ project, item }: ViewProps) {
  const [look, setLook] = useState<CardLook>("simple");
  const selected = SCREENS.some(({ id }) => id === item) ? item : undefined;
  return (
    <ReactFlowProvider>
      <div className="map" style={colorsOf(project.editing.menus?.colors)}>
        <Canvas project={project} look={look} selected={selected} onLook={setLook} onOpen={open} />
      </div>
    </ReactFlowProvider>
  );
}
