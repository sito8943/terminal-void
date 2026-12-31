import type { Direction } from "@terminal-void/engine";
import { useCallback } from "react";
import { WORDS } from "@/lang";
import { addRoom, connect, disconnect, moveRooms, nameIn, removeRoom, setDirection, setInRoom, startIn, type GameMap, type NewRoom, type Places, type Project, type SparData } from "@/shared/lib";
import { useChange } from "@/shared/hooks/useChange";

/** What a maker can do to the map. Each one is saved at once, and undone at once. */
export function useMap({ editing: { texts, langs, lang } }: Project, map: GameMap) {
  const change = useChange();
  const nameOf = useCallback((id: string) => nameIn(texts, lang, "rooms", id), [texts, lang]);

  return {
    nameOf,
    move: (places: Places) => change(moveRooms(map, places), WORDS.map.moved),
    connect: (a: string, b: string) => change(connect(map, a, b), WORDS.map.connected(nameOf(a), nameOf(b))),
    disconnect: (a: string, b: string) => change(disconnect(map, a, b), WORDS.map.disconnected(nameOf(a), nameOf(b))),
    direct: (from: string, to: string, direction: Direction | null) => change(setDirection(map, from, to, direction), WORDS.map.directed(nameOf(from), nameOf(to))),
    set: (id: string, key: "scenario" | "feature" | "boss" | "canCamp" | "quiet" | "spar", value: string | boolean | SparData | null) => change(setInRoom(map, id, key, value), WORDS.changed(WORDS.map.fields[key], nameOf(id))),
    startIn: (id: string) => change(startIn(map, id), WORDS.changed(WORDS.map.start, nameOf(id))),
    add: (room: NewRoom) => change(addRoom(map, room), WORDS.added(room.names[lang ?? ""] || room.id), { tell: true }),
    remove: (id: string) => change(removeRoom(map, texts, langs, id), WORDS.deleted(nameOf(id)), { tell: true }),
  };
}

export type MapActions = ReturnType<typeof useMap>;
