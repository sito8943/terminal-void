import { afterEach, describe, expect, it, vi } from "vitest";
import { SongManager } from "./SongManager";

/** An element that refuses to play until `allow()`, and a window that remembers its listeners. */
function setup({ isBlocked = false } = {}) {
  const listeners = new Map<string, () => void>();
  let blocked = isBlocked;
  const audio = {
    src: "",
    loop: false,
    volume: 1,
    muted: false,
    paused: true,
    play: vi.fn(() => {
      if (blocked) return Promise.reject(new Error("NotAllowedError"));
      audio.paused = false;
      return Promise.resolve();
    }),
    pause: vi.fn(() => {
      audio.paused = true;
    }),
  };
  const target = {
    addEventListener: (type: string, run: unknown) => void listeners.set(type, run as () => void),
    removeEventListener: (type: string) => void listeners.delete(type),
  };
  const player = new SongManager(
    () => audio,
    () => target,
  );
  return { audio, listeners, player, allow: () => (blocked = false) };
}

afterEach(() => vi.useRealTimers());

describe("SongManager", () => {
  it("loops a song, and the same one goes on without starting again", () => {
    const { audio, player } = setup();
    player.play("/a.mp3", 0.5);
    player.play("/a.mp3", 0.2);
    expect(audio).toMatchObject({ src: "/a.mp3", loop: true, volume: 0.2, paused: false });
    expect(audio.play).toHaveBeenCalledTimes(1);
    player.play("/b.mp3", 0.2);
    expect(audio.src).toBe("/b.mp3");
    expect(audio.play).toHaveBeenCalledTimes(2);
  });

  it("starts on the first gesture when the browser blocks it", async () => {
    const { audio, listeners, player, allow } = setup({ isBlocked: true });
    player.play("/a.mp3", 0.5);
    await Promise.resolve();
    expect([...listeners.keys()]).toEqual(["pointerdown", "keydown", "touchend"]);
    allow();
    listeners.get("keydown")?.();
    expect(audio.paused).toBe(false);
    expect(listeners.size).toBe(0);
  });

  it("fades out on a silent screen, and can come back", () => {
    vi.useFakeTimers();
    const { audio, player } = setup();
    player.play("/a.mp3", 0.8);
    player.play(undefined, 0.8);
    expect(audio.paused).toBe(false);
    vi.runAllTimers();
    expect(audio).toMatchObject({ paused: true, volume: 0 });
    player.play("/a.mp3", 0.8);
    expect(audio).toMatchObject({ paused: false, volume: 0.8 });
  });

  it("stops waiting for a gesture once there is no song", async () => {
    const { listeners, player } = setup({ isBlocked: true });
    player.play("/a.mp3", 0.5);
    await Promise.resolve();
    player.play(undefined, 0.5);
    expect(listeners.size).toBe(0);
  });
});
