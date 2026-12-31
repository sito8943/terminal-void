import { describe, expect, it } from "vitest";
import { roomFor } from "./utils";

const box = (offsetLeft: number, offsetTop: number, offsetWidth: number, offsetHeight: number) => ({ offsetLeft, offsetTop, offsetWidth, offsetHeight });
const row = { offsetHeight: 100 };

describe("roomFor", () => {
  it("is nothing when the corners are beside the column", () => {
    expect(roomFor("top", row, [box(8, 8, 100, 40), box(1200, 8, 200, 40)], box(300, 0, 800, 900))).toBe(0);
  });

  it("is what the corners over the column need, from their edge", () => {
    const corners = [box(8, 8, 100, 84), box(250, 8, 130, 40)];
    expect(roomFor("top", row, corners, box(120, 0, 800, 900))).toBe(56);
    expect(roomFor("top", row, corners, box(0, 0, 390, 900))).toBe(100);
    expect(roomFor("bottom", row, [box(250, 52, 130, 40)], box(0, 0, 390, 900))).toBe(56);
  });
});
