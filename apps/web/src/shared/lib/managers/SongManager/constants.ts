/** What a browser counts as the player's gesture, after which sound may play. */
export const GESTURES = ["pointerdown", "keydown", "touchend"] as const;
/** A song that ends on a silent screen fades out in this many steps. */
export const FADE_STEPS = 8;
export const FADE_STEP_MS = 50;
