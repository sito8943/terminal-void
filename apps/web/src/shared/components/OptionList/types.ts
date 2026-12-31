import type { Option } from "@/shared/views";

/** What the list draws of an option: one of a screen or of a dialog. */
export type ListedOption = Pick<Option, "label" | "detail" | "tip" | "show" | "portrait" | "picture" | "icon">;

export interface OptionListProps<T extends ListedOption> {
  options: T[];
  /** Indices of the options drawn elsewhere: left out, while the others keep their numbers. */
  hidden?: ReadonlySet<number> | undefined;
  /** Highlighted option (keyboard cursor). */
  selected: number;
  onChoose: (option: T) => void;
  onHover: (index: number) => void;
  /** Scroll to keep the highlighted option in view (default: yes). */
  follow?: boolean;
}
