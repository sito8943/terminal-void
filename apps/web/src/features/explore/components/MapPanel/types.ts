import type { MapStop } from "@/shared/views";
import type { ScreenPanelProps } from "@/shared/components/ScreenPanel";

export type MapPanelProps = Pick<ScreenPanelProps, "view" | "hidden" | "selected" | "onChoose" | "onHover"> & { map: readonly MapStop[][] };

export interface MapWayProps {
  way: readonly MapStop[];
}
