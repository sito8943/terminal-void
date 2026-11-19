import type { Option } from "../../views";

export interface OptionListProps {
  options: Option[];
  /** Highlighted option (keyboard cursor). */
  selected: number;
  onChoose: (option: Option) => void;
  onHover: (index: number) => void;
}
