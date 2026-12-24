import { expect, it } from "vitest";
import { pictureProblem, picturesOf } from "./pictures";

it("finds the picture of an id, of any type, and nothing else", () => {
  expect(picturesOf(["rat.png", "rat.WEBP", "rat.txt", "rats.png", "old/rat.png", "bat.webp"], "rat")).toEqual(["rat.png", "rat.WEBP"]);
});

it("says what is wrong with a picture before writing it", () => {
  expect(pictureProblem("enemies", "rat", ".webp")).toBeUndefined();
  expect(pictureProblem("enemies", "rat", null)).toBeUndefined();
  expect(pictureProblem("sounds", "rat", ".webp")).toMatch(/sounds/);
  expect(pictureProblem("enemies", "../rat", ".webp")).toMatch(/not an id/);
  expect(pictureProblem("enemies", "rat", ".exe")).toMatch(/not a picture/);
  expect(pictureProblem("enemies", "rat", ".png", 20_000_000)).toMatch(/big/);
});
