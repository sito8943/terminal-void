import type { RichLine } from "@/shared/lib/utils";
import type { Option, ScreenView } from "@/shared/views";

export interface ScreenPanelProps {
  view: ScreenView;
  /** The screen text with typewriter ids; `reveal` says how much of each line is shown (null = not yet). */
  lines: (RichLine & { id: number })[];
  reveal: (line: RichLine & { id: number }) => string | null;
  /** Options appear once the text is fully typed. */
  showOptions: boolean;
  /** Click on the panel while typing shows everything. */
  onSkip?: () => void;
  /** Options that stand elsewhere, not in the list. */
  hidden?: ReadonlySet<number>;
  /** Highlighted option (keyboard cursor). */
  selected: number;
  onChoose: (option: Option) => void;
  onHover: (index: number) => void;
}
