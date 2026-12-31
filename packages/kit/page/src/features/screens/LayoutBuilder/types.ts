/** An option as the preview draws it. */
export interface OptionView {
  id: string;
  /** What its button says. */
  says: string;
  show: string;
  wide: boolean;
  icon: readonly string[];
  picture: string | undefined;
  size: number;
}
