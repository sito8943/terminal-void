import { useEffect, useRef, useState } from "react";

/** Listening to one song in the studio: play or pause, where it is and how long it lasts. A new song stops the old one. */
export function useSongPreview(src: string | undefined) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    setIsPlaying(false);
    setTime(0);
    setDuration(0);
    if (src === undefined) return;
    const player = new Audio();
    player.preload = "metadata";
    player.src = src;
    const onTime = () => setTime(player.currentTime);
    const onLength = () => setDuration(Number.isFinite(player.duration) ? player.duration : 0);
    const onPlay = () => setIsPlaying(true);
    const onStop = () => setIsPlaying(false);
    player.addEventListener("timeupdate", onTime);
    player.addEventListener("loadedmetadata", onLength);
    player.addEventListener("durationchange", onLength);
    player.addEventListener("play", onPlay);
    player.addEventListener("pause", onStop);
    player.addEventListener("ended", onStop);
    audio.current = player;
    return () => {
      player.pause();
      player.removeEventListener("timeupdate", onTime);
      player.removeEventListener("loadedmetadata", onLength);
      player.removeEventListener("durationchange", onLength);
      player.removeEventListener("play", onPlay);
      player.removeEventListener("pause", onStop);
      player.removeEventListener("ended", onStop);
      player.removeAttribute("src");
      audio.current = null;
    };
  }, [src]);

  const toggle = () => {
    const player = audio.current;
    if (!player) return;
    if (player.paused) void player.play().catch(() => setIsPlaying(false));
    else player.pause();
  };
  const seek = (to: number) => {
    const player = audio.current;
    if (!player) return;
    player.currentTime = to;
    setTime(to);
  };
  return { isPlaying, time, duration, toggle, seek };
}
