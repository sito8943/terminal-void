// Three standard sounds, the underwater way. The rest are the app's.

import type { Note, SoundKey } from "@terminal-void/look";

const note = (frequency: number, durationMs: number, gain: number, delayMs: number, releaseMs: number): Note => ({
  frequency, durationMs, gain, waveform: "sine", delayMs, releaseMs,
});

export const SOUNDS: Partial<Record<SoundKey, Note[]>> = {
  // Two drops.
  step: [note(520, 20, 0.07, 0, 60), note(390, 20, 0.06, 180, 60)],
  heal: [note(294, 90, 0.07, 0, 160), note(440, 90, 0.06, 110, 160), note(587, 180, 0.05, 220, 260)],
  // The bell.
  boss: [note(98, 700, 0.22, 0, 1600), note(233, 500, 0.08, 0, 1400), note(311, 300, 0.05, 0, 900), note(98, 700, 0.18, 900, 1600)],
};
