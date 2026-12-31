import { areaOf, DIRECTIONS, exitsOf, nameIn, placesOf, problemsAt, type GameMap, type Point, type Project } from "@/shared/lib";
import { WORDS } from "@/lang";
import { TONES } from "./constants";
import type { RoomCard, Way } from "./types";

export const toneOf = (map: GameMap, area: string): number => Math.max(0, map.areas.indexOf(area)) % TONES;

/** The errors and warnings of a room and of its texts, in the language the maker writes in. */
export const problemsOfRoom = ({ problems, editing: { lang } }: Project, id: string) => [
  ...problemsAt(problems, `rooms.${id}`),
  ...problemsAt(problems, `texts.${lang}.content.rooms.${id}`),
];

export function cardsOf(project: Project, map: GameMap, selected: string | undefined): RoomCard[] {
  const { texts, lang } = project.editing;
  const name = (table: string, id: string) => nameIn(texts, lang, table, id);
  const places = placesOf(map);
  return Object.entries(map.rooms).map(([id, { scenario, feature, boss }]) => {
    const [x, y] = places[id] ?? [0, 0];
    const things: RoomCard["data"]["things"] = [
      ...(id === map.startRoom ? [{ kind: "start" as const, name: WORDS.map.start }] : []),
      ...(feature ? [{ kind: "feature" as const, name: name("features", feature) }] : []),
      ...(boss ? [{ kind: "boss" as const, name: name("enemies", boss) }] : []),
    ];
    const data = { name: name("rooms", id), scenario: name("scenarios", scenario), things, tone: toneOf(map, areaOf(map, id)), problems: problemsOfRoom(project, id).length };
    return { id, type: "room", position: { x, y }, selected: id === selected, ariaLabel: data.name, data };
  });
}

const wantsMotion = () => !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
/** How long the map takes to move: nothing for who asks for less motion. */
export const motion = () => ({ duration: wantsMotion() ? 200 : 0 });

/** The sides that face each other. */
export function sides([ax, ay]: Point, [bx, by]: Point): [string, string] {
  if (Math.abs(bx - ax) >= Math.abs(by - ay)) return bx > ax ? ["right", "left"] : ["left", "right"];
  return by > ay ? ["bottom", "top"] : ["top", "bottom"];
}

/** One line per path, whoever says it. */
export function waysOf(map: GameMap, cards: readonly RoomCard[]): Way[] {
  const places = new Map(cards.map(({ id, position }) => [id, [position.x, position.y] as const]));
  const ids = Object.keys(map.rooms);
  return ids.flatMap((a, i) =>
    exitsOf(map, a).flatMap((b): Way[] => {
      const from = places.get(a);
      const to = places.get(b);
      const isBack = exitsOf(map, b).includes(a);
      if (!from || !to || a === b || (isBack && ids.indexOf(b) < i)) return [];
      const [sourceHandle, targetHandle] = sides(from, to);
      return [{ id: `${a} ${b}`, source: a, target: b, sourceHandle, targetHandle, className: isBack ? "way" : "way way--broken", data: { isBroken: !isBack } }];
    }),
  );
}

/** Something the file says and the game doesn't have stays in the list, or it would look like another one. */
export const withOwn = (ids: readonly string[], own: string | undefined) => (own === undefined || ids.includes(own) ? ids : [own, ...ids]);

/** The directions a path can have, with the ones other paths of the room took marked and off. What the file says stays listed. */
export function directionOptions(directions: Readonly<Record<string, string>>, to: string, roomName: (id: string) => string) {
  const words = WORDS.map;
  const own = directions[to];
  const odd = own === undefined || (DIRECTIONS as readonly string[]).includes(own) ? [] : [{ value: own, label: own }];
  return [
    { value: "", label: words.noDirection },
    ...DIRECTIONS.map((direction) => {
      const other = Object.keys(directions).find((exit) => exit !== to && directions[exit] === direction);
      const name = words.directions[direction];
      return other === undefined ? { value: direction, label: name } : { value: direction, label: words.directionTaken(name, roomName(other)), disabled: true };
    }),
    ...odd,
  ];
}
