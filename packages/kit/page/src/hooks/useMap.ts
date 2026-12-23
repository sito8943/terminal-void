import { useCallback } from "react";
import { WORDS } from "../lang";
import { addRoom, connect, disconnect, moveRooms, nameIn, removeRoom, setInRoom, startIn, type GameMap, type NewRoom, type Places, type Project } from "../lib";
import { useChange } from "./useChange";

/** What a maker can do to the map. Each one is saved at once, and undone at once. */
export function useMap({ editing: { texts, langs, mainLang } }: Project, map: GameMap) {
  const change = useChange();
  const nameOf = useCallback((id: string) => nameIn(texts, mainLang, "rooms", id), [texts, mainLang]);

  return {
    nameOf,
    move: (places: Places) => change(moveRooms(map, places), WORDS.map.moved),
    connect: (a: string, b: string) => change(connect(map, a, b), WORDS.map.connected(nameOf(a), nameOf(b))),
    disconnect: (a: string, b: string) => change(disconnect(map, a, b), WORDS.map.disconnected(nameOf(a), nameOf(b))),
    set: (id: string, key: "scenario" | "feature" | "boss", value: string | null) => change(setInRoom(map, id, key, value), WORDS.changed(WORDS.map.fields[key], nameOf(id))),
    startIn: (id: string) => change(startIn(map, id), WORDS.changed(WORDS.map.start, nameOf(id))),
    add: (room: NewRoom) => change(addRoom(map, room), WORDS.added(room.names[mainLang ?? ""] || room.id)),
    remove: (id: string) => change(removeRoom(map, texts, langs, id), WORDS.deleted(nameOf(id))),
  };
}

export type MapActions = ReturnType<typeof useMap>;
