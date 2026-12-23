import { describe, expect, it } from "vitest";
import { drawTree } from "./mapTree";
import type { MapTree } from "./types";

const tree = (id: string, ...branches: MapTree[]): MapTree => ({ room: { id, visited: true, others: [] }, branches });

describe("drawTree", () => {
  it("draws branches of branches", () => {
    const drawn = drawTree(tree("a", tree("b", tree("c"), tree("d")), tree("e", tree("f"), tree("g", tree("h")))), ({ id }) => ({ label: id, notes: id === "b" ? ["note"] : [] }));
    expect(drawn).toEqual(["a", "├─ b", "│  │ note", "│  ├─ c", "│  │", "│  d", "│", "e", "├─ f", "│", "g", "│", "h"]);
  });
});
