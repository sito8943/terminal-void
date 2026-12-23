import { useToast } from "@sito/ui";
import { useCallback } from "react";
import { WORDS } from "../lang";
import { addRoom, connect, disconnect, moveRooms, nameIn, removeRoom, setInRoom, startIn, type Edit, type GameMap, type NewRoom, type Places, type Project } from "../lib";
import { useStudio } from "./useStudio";

/** What a maker can do to the map. Each one is saved at once, and undone at once. */
export function useMap({ editing: { texts, langs, mainLang } }: Project, map: GameMap) {
  const { save, reload } = useStudio();
  const toast = useToast();
  const nameOf = useCallback((id: string) => nameIn(texts, mainLang, "rooms", id), [texts, mainLang]);

  const change = async (edits: readonly Edit[], label: string): Promise<boolean> => {
    if (edits.length === 0) return true;
    const result = await save({ edits, label });
    if (result.ok) return true;
    toast({ color: "error", message: result.conflict ? WORDS.map.conflict(result.error) : result.error });
    // Also puts a card back where it was.
    reload();
    return false;
  };

  return {
    nameOf,
    move: (places: Places) => change(moveRooms(map, places), WORDS.map.moved),
    connect: (a: string, b: string) => change(connect(map, a, b), WORDS.map.connected(nameOf(a), nameOf(b))),
    disconnect: (a: string, b: string) => change(disconnect(map, a, b), WORDS.map.disconnected(nameOf(a), nameOf(b))),
    set: (id: string, key: "scenario" | "feature" | "boss", value: string | null) => change(setInRoom(map, id, key, value), WORDS.map.changed(WORDS.map.fields[key], nameOf(id))),
    startIn: (id: string) => change(startIn(map, id), WORDS.map.changed(WORDS.map.start, nameOf(id))),
    add: (room: NewRoom) => change(addRoom(map, room), WORDS.map.added(room.names[mainLang ?? ""] || room.id)),
    remove: (id: string) => change(removeRoom(map, texts, langs, id), WORDS.map.deleted(nameOf(id))),
  };
}

export type MapActions = ReturnType<typeof useMap>;
