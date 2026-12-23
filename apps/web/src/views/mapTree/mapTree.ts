// The rooms of an area as a tree that text can draw, whatever the shape of the game's map.

import { areaOf, dataOf, pathTo } from "../../lib/engine";
import type { MapRoom, MapTree } from "./types";

const exitsOf = (room: string): readonly string[] => dataOf("rooms", room).exits;
const size = (tree: MapTree): number => 1 + tree.branches.reduce((sum, branch) => sum + size(branch), 0);

/** From the room closest to the start of the game. Usually one tree; more if the hero knows parts that don't touch. */
export function mapTrees(visited: readonly string[], area: string): MapTree[] {
  const known = new Set(visited);
  const inArea = (room: string) => areaOf(room) === area;
  const shown = new Set([...visited, ...visited.flatMap(exitsOf)].filter(inArea));
  /** Only a room the hero has been in tells where its exits go. */
  const next = (room: string) => (known.has(room) ? exitsOf(room).filter((to) => shown.has(to)) : []);

  const placed = new Set<string>();
  const growFrom = (start: string): MapTree => {
    const root: MapTree = { room: { id: start, visited: known.has(start), others: [] }, branches: [] };
    placed.add(start);
    // Level by level, so every room hangs from the one closest to the start.
    const queue = [{ tree: root, from: "" }];
    for (const { tree, from } of queue) {
      for (const to of next(tree.room.id)) {
        if (to === from) continue;
        if (placed.has(to)) {
          tree.room.others.push(to);
          continue;
        }
        placed.add(to);
        const branch: MapTree = { room: { id: to, visited: known.has(to), others: [] }, branches: [] };
        tree.branches.push(branch);
        queue.push({ tree: branch, from: tree.room.id });
      }
    }
    return root;
  };
  const byDistance = [...shown].sort((a, b) => Number(known.has(b)) - Number(known.has(a)) || pathTo(a).length - pathTo(b).length);
  return byDistance.flatMap((room) => (placed.has(room) ? [] : [growFrom(room)]));
}

/** One text per line. The longest branch goes on straight down; the others come out to the right. */
export function drawTree(tree: MapTree, describe: (room: MapRoom) => { label: string; notes: string[] }): string[] {
  const { label, notes } = describe(tree.room);
  const branches = [...tree.branches].sort((a, b) => size(a) - size(b));
  const trunk = branches.pop();
  const line = trunk ? "│" : " ";
  const sides = branches.flatMap((branch) => drawTree(branch, describe).map((text, i) => `${i === 0 ? "├─ " : "│  "}${text}`));
  return [label, ...notes.map((note) => `${line} ${note}`), ...sides, ...(trunk ? ["│", ...drawTree(trunk, describe)] : [])];
}
