import type { Edge, Node } from "@xyflow/react";
import type { Screen } from "@/features/screens/types";
import type { TextRow } from "@/shared/lib";

export type CardLook = "simple" | "preview";

export interface CardOption {
  id: string;
  name: string;
  /** "text", "both" or "icon". */
  show: string;
  isWide: boolean;
  icon: readonly string[];
}

export type ScreenCard = Node<
  {
    screen: Screen;
    name: string;
    look: CardLook;
    /** Its texts, line by line, in the language the maker writes in. */
    lines: readonly string[];
    /** How many texts it has (a list of lines is one). */
    texts: number;
    /** By language, its texts nobody wrote yet. */
    missing: Readonly<Record<string, number>>;
    options: readonly CardOption[];
    about: string | undefined;
    /** The name of its flow, on the first card of each flow. */
    flowName: string | undefined;
    isStart: boolean;
    /** Its panel is open. */
    isOpen: boolean;
    /** Another screen is open, and this one leads to it or comes from it. */
    isNear: boolean;
    /** It has what the maker searches for. */
    isFound: boolean;
  },
  "screen"
>;

export type ScreenWay = Edge<
  {
    /** The drawings of the options that go there; none when the game goes by itself. */
    icons: readonly (readonly string[])[];
    /** It jumps over other cards, so it bends around them. */
    isArc: boolean;
    /** It leaves or reaches the open screen. */
    isHot: boolean;
  },
  "way"
>;

/** What a search found: a text of a screen, or the screen by its name. */
export interface Found {
  screen: string;
  row: TextRow | undefined;
}
