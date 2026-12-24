import type { RichLine } from "@/shared/lib/utils";

export interface HistoryLogLine {
  id: number;
  line: RichLine;
  /** Visible characters (partial while typing). */
  length: number;
  className: string;
}

export interface HistoryLogProps {
  lines: HistoryLogLine[];
  /** Click anywhere on the log (e.g. to skip typing). */
  onClick?: () => void;
}
