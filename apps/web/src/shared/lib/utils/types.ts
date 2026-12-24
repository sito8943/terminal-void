/** [start, end) range of a line that is a dice detail. */
export interface Span {
  start: number;
  end: number;
}

/** Display text without markers + its dice ranges. */
export interface RichLine {
  text: string;
  spans: Span[];
}

export interface Segment {
  text: string;
  dice: boolean;
}
