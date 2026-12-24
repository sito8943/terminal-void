import type { MapStop } from "@/shared/views";

export const STOP_BOX: Readonly<Record<MapStop["state"], string>> = {
  here: "border-accent bg-accent/20 text-accent font-bold",
  visited: "border-fg/60 bg-bg text-fg",
  seen: "border-dashed border-dim bg-bg text-dim",
};
