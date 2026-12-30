import { entryOf } from "@terminal-void/engine";
import type { GameLook } from "@terminal-void/look";
import { groupOf } from "@/shared/lib/screens";

/** The address of a screen's song: its own, else its group's; none when neither has one, or its file is missing. */
export function songFor(screen: string, { songs = {}, songFiles = {} }: Pick<GameLook, "songs" | "songFiles">): string | undefined {
  const group = groupOf(screen);
  const id = entryOf(songs, screen) ?? (group === undefined ? undefined : entryOf(songs, group));
  return id === undefined ? undefined : entryOf(songFiles, id);
}
