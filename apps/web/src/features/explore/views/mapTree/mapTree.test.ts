import { describe, expect, it } from "vitest";
import { drawWay, wayOf } from "./mapTree";
import type { MapTree } from "./types";

const tree = (id: string, ...branches: MapTree[]): MapTree => ({ room: { id, visited: true, others: [] }, branches });

describe("drawWay", () => {
  it("draws branches of branches", () => {
    const all = tree("a", tree("b", tree("c"), tree("d")), tree("e", tree("f"), tree("g", tree("h"))));
    const way = wayOf(all, ({ id }) => ({ state: "visited", name: id, notes: id === "b" ? [{ text: "note" }] : [] }));
    expect(way.map(({ name }) => name)).toEqual(["a", "e", "g", "h"]);
    expect(drawWay(way)).toEqual(["■ a", "├─ ■ b", "│  │ note", "│  ├─ ■ c", "│  │", "│  ■ d", "│", "■ e", "├─ ■ f", "│", "■ g", "│", "■ h"]);
  });
});
