import { FADE_STEP_MS, FADE_STEPS, GESTURES } from "./constants";
import type { GestureTarget, SongElement } from "./types";

/** Loops one song at a time, on a single element (phones let it play again without a new gesture). */
export class SongManager {
  private audio: SongElement | null = null;
  private wanted: string | null = null;
  private fade: ReturnType<typeof setInterval> | null = null;
  private isWaiting = false;

  constructor(
    private readonly create: () => SongElement = () => new Audio(),
    private readonly target: () => GestureTarget = () => window,
  ) {}

  /** `src`: the song to hear now; the same one goes on. `undefined`: silence. `volume`: 0 to 1. */
  play(src: string | undefined, volume: number): void {
    if (src === undefined) return this.fadeOut();
    this.endFade();
    const audio = (this.audio ??= this.create());
    audio.loop = true;
    audio.volume = volume;
    // Some phones ignore the volume, not this.
    audio.muted = volume === 0;
    if (this.wanted !== src) {
      this.wanted = src;
      audio.src = src;
      this.start();
    } else if (audio.paused) this.start();
  }

  /** At once, and no longer waiting for a gesture. */
  stop(): void {
    this.endFade();
    this.wanted = null;
    this.stopWaiting();
    this.audio?.pause();
  }

  private readonly start = (): void => {
    this.stopWaiting();
    // Browsers refuse to play before the player does something: tried again then. A song that changed meanwhile rejects too.
    this.audio?.play()?.catch(() => this.waitForGesture());
  };

  private waitForGesture(): void {
    if (this.isWaiting || this.wanted === null) return;
    this.isWaiting = true;
    for (const gesture of GESTURES) this.target().addEventListener(gesture, this.start);
  }

  private stopWaiting(): void {
    if (!this.isWaiting) return;
    this.isWaiting = false;
    for (const gesture of GESTURES) this.target().removeEventListener(gesture, this.start);
  }

  private fadeOut(): void {
    const audio = this.audio;
    if (this.wanted === null || !audio || this.fade) return;
    this.stopWaiting();
    const step = audio.volume / FADE_STEPS;
    if (audio.paused || step === 0) return this.stop();
    let left = FADE_STEPS;
    this.fade = setInterval(() => {
      left -= 1;
      audio.volume = Math.max(0, step * left);
      if (left <= 0) this.stop();
    }, FADE_STEP_MS);
  }

  private endFade(): void {
    if (this.fade) clearInterval(this.fade);
    this.fade = null;
  }
}
