import type { GameState } from "@terminal-void/engine";
import { resolveName, type Locale } from "@/lang";
import { areaOf, dataOf } from "@/shared/lib/engine";
import { GAME } from "@/shared/lib/game";
import { MAP_MARKS } from "@/shared/views/constants";
import { mapTrees, wayOf, type MapRoom } from "./mapTree";
import type { MapNote, ScreenView } from "@/shared/views/types";
import { backOption } from "@/shared/views/utils";

/** One area: the rooms the hero has been in and the ones next to them, joined by their exits. The other known areas are options. */
export function mapView(t: Locale, game: GameState, area = areaOf(game.room)): ScreenView {
  const { visited, room: here, respawn, searched, character } = game;
  const name = (ref: "room" | "area", id: string) => resolveName(t, { ref, id });
  const levels = (id: string) => t.ui.lines.areaLevels(name("area", id), ...dataOf("areas", id).levels);

  const notes = ({ id, visited: known, others }: MapRoom): MapNote[] => {
    const { boss, feature, exits } = dataOf("rooms", id);
    const ways = known ? exits.filter((to) => areaOf(to) !== area).map((to) => ({ text: `→ ${levels(areaOf(to))}`, icon: "leave" as const })) : [];
    return [
      ...(boss && !character?.defeatedEnemies.includes(boss) ? [{ text: t.ui.map.boss, icon: "boss" as const }] : []),
      ...(known && feature && !searched.includes(id) ? [{ text: resolveName(t, { ref: "feature", id: feature }), icon: "search" as const }] : []),
      ...(id === respawn && id !== GAME.startRoom ? [{ text: t.ui.map.camp, icon: "camp" as const }] : []),
      ...(others.length > 0 ? [{ text: t.ui.map.alsoTo(others.map((to) => name("room", to)).join(", ")) }] : []),
      ...ways,
    ];
  };
  const stateOf = ({ id, visited: known }: MapRoom) => (id === here ? "here" : known ? "visited" : "seen");

  const areas = Object.keys(GAME.areas).filter((id) => id !== area && visited.some((room) => areaOf(room) === id));
  return {
    title: t.ui.titles.map,
    tone: "info",
    lines: [levels(area), t.ui.map.legend(MAP_MARKS.here, MAP_MARKS.visited, MAP_MARKS.seen)],
    map: mapTrees(visited, area).map((tree) => wayOf(tree, (room) => ({ state: stateOf(room), name: name("room", room.id), notes: notes(room) }))),
    instant: true,
    options: [...areas.map((id) => ({ label: name("area", id), effect: { kind: "map" as const, area: id } })), backOption(t)],
  };
}
