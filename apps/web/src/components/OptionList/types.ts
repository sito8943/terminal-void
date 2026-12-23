import type { Option } from "../../views";

/** Any list with labels: the options of a screen or those of a dialog. */
export interface OptionListProps<T extends Pick<Option, "label" | "detail" | "portrait">> {
  options: T[];
  /** Highlighted option (keyboard cursor). */
  selected: number;
  onChoose: (option: T) => void;
  onHover: (index: number) => void;
  /** Scroll to keep the highlighted option in view (default: yes). */
  follow?: boolean;
}
