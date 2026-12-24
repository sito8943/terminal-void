import { expect, it } from "vitest";
import { STANDARD_SOUNDS } from "./constants";
import { SOUNDS, withOverrides } from "./sounds";

const beep = { frequency: 440, durationMs: 10, gain: 0.1, waveform: "sine", delayMs: 0, releaseMs: 5 } as const;

it("a game replaces the notes of some sounds; each keeps its volume channel", () => {
  const sounds = withOverrides(STANDARD_SOUNDS, { hit: [beep], type: [beep, beep] });
  expect(sounds.hit).toEqual({ type: "tone", channelId: "sfx", tones: [beep] });
  expect(sounds.type).toEqual({ type: "tone", channelId: "ui", tones: [beep, beep] });
  expect(sounds.crit).toBe(STANDARD_SOUNDS.crit);
  expect(STANDARD_SOUNDS.hit.tones).not.toEqual([beep]);
});

it("Terminal Void plays the standard ones", () => {
  expect(SOUNDS).toEqual(STANDARD_SOUNDS);
});
