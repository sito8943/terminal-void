import type { Option } from "../../views";

export interface OptionListProps {
  options: Option[];
  onChoose: (option: Option) => void;
}
