import type { Edge, Node } from "@xyflow/react";

export type RoomCard = Node<
  {
    name: string;
    scenario: string;
    /** What there is in it, by name. */
    things: readonly { kind: "start" | "feature" | "boss"; name: string }[];
    /** Its color: the one of its area. */
    tone: number;
    problems: number;
  },
  "room"
>;

/** `isBroken`: it only goes one way. */
export type Way = Edge<{ isBroken: boolean }>;

export type Draft = { from: string | undefined; at: readonly [number, number] };
