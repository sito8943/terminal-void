/** What the songs need of an `<audio>` element. */
export type SongElement = Pick<HTMLAudioElement, "src" | "loop" | "volume" | "muted" | "paused" | "play" | "pause">;

/** Where the player's first gesture is heard: the window. */
export type GestureTarget = Pick<Window, "addEventListener" | "removeEventListener">;
