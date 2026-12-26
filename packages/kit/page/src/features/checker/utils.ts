import { screenOf } from "@/features/screens";
import { addressOf, THING_TABLES, type Problem, type ThingTable } from "@/shared/lib";

const isThing = (table: string | undefined): table is ThingTable => (THING_TABLES as readonly (string | undefined)[]).includes(table);

/** Where a text with a problem is written: its screen, the page of its thing, or its room on the map. */
export function addressOfText({ where }: Problem): string {
  const path = where.split(".").slice(2);
  const screen = screenOf(path);
  if (screen) return addressOf("screens", screen.id);
  const [part, table, id] = path;
  if (part !== "content") return addressOf("screens");
  if (table === "rooms") return addressOf("map", id);
  // Attacks are named in the enemies that make them.
  if (table === "attacks") return addressOf("enemies");
  return isThing(table) ? addressOf(table, id) : addressOf("screens");
}
