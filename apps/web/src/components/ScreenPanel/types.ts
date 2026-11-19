import type { Option, ScreenView } from "../../views";

export interface ScreenPanelProps {
  view: ScreenView;
  onChoose: (option: Option) => void;
}
