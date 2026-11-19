import type { Option, ScreenView } from "../../views";

export interface ScreenPanelProps {
  view: ScreenView;
  /** Highlighted option (keyboard cursor). */
  selected: number;
  onChoose: (option: Option) => void;
  onHover: (index: number) => void;
}
