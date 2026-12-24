import { expect, it } from "vitest";
import { lastTypedId } from "./utils";

const lines = [{ id: 4, text: "one" }, { id: 5, text: "two" }, { id: 6, text: "three" }];
const typing = (shown: Record<number, string>) => ({ done: false, reveal: (l: { id: number }) => shown[l.id] ?? null });

it("a line counts once all of it is on screen", () => {
  expect(lastTypedId(lines, typing({ 4: "one", 5: "tw" }), 7)).toBe(4);
  expect(lastTypedId(lines, typing({ 4: "one", 5: "two" }), 7)).toBe(5);
  expect(lastTypedId(lines, { ...typing({}), done: true }, 7)).toBe(7);
});
