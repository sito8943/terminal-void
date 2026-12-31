import type { Direction } from "@terminal-void/engine";

/** The icon of each direction, which is also the key of its word. */
export const DIRECTION_WORDS = { forward: "goForward", back: "goBack", left: "goLeft", right: "goRight", up: "goUp", down: "goDown" } as const satisfies Record<Direction, string>;
