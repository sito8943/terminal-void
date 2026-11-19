export interface HistoryLogLine {
  id: number;
  /** Visible text (may be partial while typing). */
  text: string;
  className: string;
}

export interface HistoryLogProps {
  lines: HistoryLogLine[];
  /** Click anywhere on the log (e.g. to skip typing). */
  onClick?: () => void;
}
