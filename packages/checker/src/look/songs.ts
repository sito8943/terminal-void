import { SCREEN_GROUPS, SCREEN_IDS } from "@terminal-void/look";
import { obj } from "../data";
import { suggestion, warning } from "../report";
import type { Problem } from "../types";
import type { Subject } from "./types";

/** Screens that have a song: only screens of the app (or their groups), only songs that are there; and songs nobody plays. */
export function songs({ look }: Subject): Problem[] {
  const said = look.songs;
  if (said !== undefined && (typeof said !== "object" || said === null || Array.isArray(said))) return [warning("songs", 'It has to be a table, like { "title": "theme" }.')];
  const keys = [...SCREEN_IDS, ...Object.keys(SCREEN_GROUPS)];
  const files = Object.keys(obj(look.songFiles));
  const entries = Object.entries(obj(said));
  const used = new Set(entries.map(([, id]) => id));
  return [
    ...entries.flatMap(([key, id]) => [
      ...(keys.includes(key) ? [] : [warning(`songs.${key}`, `"${key}" is not a screen of the app, so its song never plays. ${suggestion(key, keys)}`)]),
      ...(typeof id === "string" && files.includes(id) ? [] : [warning(`songs.${key}`, `There is no song "${String(id)}": the screen is silent. Put it in songs/${String(id)}.mp3 (or .ogg).`)]),
    ]),
    ...files.filter((id) => !used.has(id)).map((id) => warning(`songs/${id}`, "No screen plays this song. Give it to one in look.json, or delete the file.")),
  ];
}
