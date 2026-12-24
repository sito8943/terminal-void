import type { MapStop } from "@/views";
import type { ScreenPanelProps } from "@/components/ScreenPanel";

export type MapPanelProps = Pick<ScreenPanelProps, "view" | "selected" | "onChoose" | "onHover"> & { map: readonly MapStop[][] };

export interface MapWayProps {
  way: readonly MapStop[];
}
