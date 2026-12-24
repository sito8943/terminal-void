import type { MessageKey } from "@terminal-void/engine";
import type { ToneDefinition } from "sito-sound-provider";
import type { Element, SoundKey, ToneSound } from "./types";

/** Lines that bring enemies in: their pictures appear when one of these is typed. */
export const ARRIVAL_KEYS: ReadonlySet<MessageKey> = new Set<MessageKey>([
  "boss.appears",
  "explore.battle.appears",
  "explore.battle.group",
  "explore.surprise.appears",
  "explore.surprise.group",
  "rest.ambush.appears",
  "rest.ambush.group",
]);

/** Theme colors (global.css) of each element's flash. */
export const ELEMENT_COLORS: Record<Element, string> = {
  fire: "var(--color-warn)",
  cold: "var(--color-story)",
  force: "var(--color-dice)",
  dark: "var(--color-bad)",
  lightning: "var(--color-accent)",
  holy: "var(--color-good)",
};

/** When the player skips the text many lines end at once: only the last sounds play, one after another. */
export const MAX_SOUNDS = 3;
export const SOUND_GAP_MS = 110;

/** When there are too many sounds, these are left out first. */
export const MINOR_SOUNDS: ReadonlySet<SoundKey> = new Set<SoundKey>(["step", "alert", "fight", "turn"]);

const note = (frequency: number, durationMs: number, gain: number, waveform: OscillatorType, delayMs = 0, releaseMs = 60): ToneDefinition => ({
  frequency, durationMs, gain, waveform, delayMs, releaseMs,
});
const sound = (...tones: ToneDefinition[]): ToneSound => ({ type: "tone", channelId: "sfx", tones });
/** Typing and menus play all the time: very quiet, and with their own volume. */
const uiSound = (...tones: ToneDefinition[]): ToneSound => ({ type: "tone", channelId: "ui", tones });

/** The sounds of any game; a game can replace some (see sounds.ts). Made of notes: no audio files to download. */
export const STANDARD_SOUNDS: Record<SoundKey, ToneSound> = {
  hit: sound(note(190, 25, 0.12, "square"), note(95, 40, 0.14, "triangle", 20)),
  crit: sound(note(240, 25, 0.14, "square"), note(120, 60, 0.16, "sawtooth", 25), note(55, 140, 0.22, "triangle", 50, 160)),
  miss: sound(note(720, 18, 0.03, "sine"), note(540, 18, 0.03, "sine", 28), note(380, 22, 0.025, "sine", 56)),
  hurt: sound(note(110, 70, 0.12, "sawtooth"), note(78, 110, 0.13, "sawtooth", 60, 120)),
  heal: sound(note(392, 60, 0.06, "sine"), note(523, 60, 0.06, "sine", 80), note(659, 130, 0.06, "sine", 160, 180)),
  // Getting MP back: higher and glassier than healing.
  mana: sound(note(659, 50, 0.045, "triangle"), note(988, 50, 0.04, "sine", 70), note(1319, 50, 0.035, "sine", 140), note(1760, 160, 0.03, "sine", 210, 260)),
  shield: sound(note(880, 30, 0.05, "triangle"), note(1320, 120, 0.04, "sine", 30, 200)),
  fall: sound(note(330, 50, 0.07, "square"), note(247, 50, 0.07, "square", 70), note(165, 60, 0.07, "square", 140), note(82, 130, 0.09, "square", 210, 160)),
  levelUp: sound(
    note(392, 80, 0.06, "square"), note(523, 80, 0.06, "square", 100), note(659, 80, 0.06, "square", 200),
    note(784, 260, 0.07, "square", 300, 260), note(523, 260, 0.05, "triangle", 300, 260),
  ),
  treasure: sound(note(988, 60, 0.05, "square"), note(1319, 220, 0.05, "square", 80, 220)),
  boss: sound(note(65, 900, 0.24, "sine", 0, 1500), note(131, 700, 0.12, "sine", 0, 1200), note(185, 400, 0.05, "triangle", 0, 900), note(62, 900, 0.18, "sine", 900, 1500)),
  defeat: sound(note(440, 90, 0.07, "sawtooth"), note(294, 100, 0.07, "sawtooth", 100), note(175, 120, 0.08, "sawtooth", 210), note(60, 420, 0.12, "sawtooth", 340, 500)),
  fire: sound(note(140, 60, 0.1, "sawtooth"), note(210, 60, 0.09, "sawtooth", 45), note(98, 160, 0.12, "sawtooth", 100, 180)),
  cold: sound(note(1568, 50, 0.04, "sine"), note(1976, 60, 0.04, "triangle", 60), note(2637, 160, 0.03, "sine", 130, 240)),
  force: sound(note(523, 40, 0.06, "triangle"), note(1047, 90, 0.05, "triangle", 45, 140)),
  dark: sound(note(123, 120, 0.12, "triangle"), note(116, 220, 0.12, "sawtooth", 60, 240)),
  // A crack: three quick jumps down, then a rumble.
  lightning: sound(note(1760, 18, 0.07, "square"), note(880, 18, 0.07, "square", 25), note(1320, 18, 0.06, "sawtooth", 50), note(90, 220, 0.12, "sawtooth", 80, 240)),
  // A bright chime going up.
  holy: sound(note(784, 70, 0.05, "sine"), note(988, 70, 0.05, "sine", 70), note(1319, 200, 0.05, "triangle", 140, 280), note(1976, 260, 0.025, "sine", 160, 320)),
  step: sound(note(180, 18, 0.09, "triangle", 0, 40), note(150, 18, 0.09, "triangle", 190, 40)),
  alert: sound(note(622, 50, 0.05, "square"), note(932, 130, 0.05, "square", 90, 120)),
  fight: sound(note(147, 80, 0.09, "sawtooth"), note(196, 80, 0.09, "sawtooth", 110), note(294, 200, 0.09, "sawtooth", 220, 160)),
  turn: sound(note(587, 40, 0.035, "sine"), note(880, 90, 0.035, "sine", 70, 140)),
  flee: sound(
    note(200, 12, 0.09, "triangle", 0, 30), note(170, 12, 0.09, "triangle", 90, 30), note(210, 12, 0.07, "triangle", 170, 30),
    note(180, 12, 0.055, "triangle", 245, 30), note(220, 12, 0.04, "triangle", 315, 30), note(190, 12, 0.025, "triangle", 380, 30),
  ),
  fleeFailed: sound(note(205, 12, 0.09, "triangle", 0, 30), note(172, 12, 0.09, "triangle", 90, 30), note(92, 120, 0.11, "sawtooth", 180, 100)),
  coins: sound(note(2093, 25, 0.03, "square"), note(2637, 30, 0.03, "square", 70), note(3136, 90, 0.025, "triangle", 140, 160)),
  equip: sound(note(1245, 15, 0.04, "square"), note(830, 25, 0.05, "triangle", 50), note(1661, 100, 0.03, "sine", 90, 200)),
  save: sound(note(300, 18, 0.045, "square"), note(450, 18, 0.045, "square", 60), note(301, 18, 0.045, "square", 120), note(600, 80, 0.045, "square", 180, 80)),
  type: uiSound(note(1700, 3, 0.008, "square", 0, 10)),
  move: uiSound(note(520, 6, 0.018, "square", 0, 15)),
  select: uiSound(note(660, 12, 0.03, "square", 0, 30)),
  // A sheet unrolled, and rolled up again.
  mapOpen: uiSound(note(330, 20, 0.035, "triangle", 0, 30), note(494, 20, 0.035, "triangle", 45, 30), note(740, 60, 0.03, "triangle", 90, 90)),
  mapClose: uiSound(note(740, 20, 0.03, "triangle", 0, 30), note(494, 20, 0.035, "triangle", 45, 30), note(330, 60, 0.035, "triangle", 90, 90)),
};
