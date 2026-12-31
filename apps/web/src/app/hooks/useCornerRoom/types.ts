/** Where an element stands in the screen or in its row, as laid out: the screen effects don't move it. */
export type Box = Pick<HTMLElement, "offsetLeft" | "offsetTop" | "offsetWidth" | "offsetHeight">;

export type RowBox = Pick<HTMLElement, "offsetHeight">;
