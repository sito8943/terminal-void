import type { GameState } from "@terminal-void/engine";
import { resolveName, type Locale } from "../lang";
import { areaOf, dataOf } from "../lib/engine";
import { GAME } from "../lib/game";
import { MAP_MARKS } from "./constants";
import { drawTree, mapTrees, type MapRoom } from "./mapTree";
import type { ScreenView } from "./types";
import { backOption } from "./utils";

/** One area: the rooms the hero has been in and the ones next to them, joined by their exits. The other known areas are options. */
export function mapView(t: Locale, game: GameState, area = areaOf(game.room)): ScreenView {
  const { visited, room: here, respawn, searched, character } = game;
  const name = (ref: "room" | "area", id: string) => resolveName(t, { ref, id });
  const levels = (id: string) => t.ui.lines.areaLevels(name("area", id), ...dataOf("areas", id).levels);

  /** What there is to know about a room, one thing per line. */
  const notes = ({ id, visited: known, others }: MapRoom): string[] => {
    const { boss, feature, exits } = dataOf("rooms", id);
    const ways = known ? exits.filter((to) => areaOf(to) !== area).map((to) => `→ ${levels(areaOf(to))}`) : [];
    return [
      ...(boss && !character?.defeatedEnemies.includes(boss) ? [t.ui.map.boss] : []),
      ...(known && feature && !searched.includes(id) ? [resolveName(t, { ref: "feature", id: feature })] : []),
      ...(id === respawn && id !== GAME.startRoom ? [t.ui.map.camp] : []),
      ...(others.length > 0 ? [t.ui.map.alsoTo(others.map((to) => name("room", to)).join(", "))] : []),
      ...ways,
    ];
  };
  const mark = ({ id, visited: known }: MapRoom) => (id === here ? MAP_MARKS.here : known ? MAP_MARKS.visited : MAP_MARKS.seen);
  const drawing = mapTrees(visited, area).flatMap((tree) => drawTree(tree, (room) => ({ label: `${mark(room)} ${name("room", room.id)}`, notes: notes(room) })));

  const areas = Object.keys(GAME.areas).filter((id) => id !== area && visited.some((room) => areaOf(room) === id));
  return {
    title: t.ui.titles.map,
    tone: "info",
    // The drawing is one text, so nothing separates its lines.
    lines: [levels(area), drawing.join("\n"), t.ui.map.legend(MAP_MARKS.here, MAP_MARKS.visited, MAP_MARKS.seen)],
    instant: true,
    options: [...areas.map((id) => ({ label: t.ui.map.see(name("area", id)), effect: { kind: "map" as const, area: id } })), backOption(t)],
  };
}
