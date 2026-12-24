import { expect, it } from "vitest";
import { progressBar } from "./utils";

it("progressBar keeps its width", () => {
  expect(progressBar(0)).toBe(`[${"-".repeat(20)}]`);
  expect(progressBar(0.5)).toBe(`[${"#".repeat(10)}${"-".repeat(10)}]`);
  expect(progressBar(7)).toBe(`[${"#".repeat(20)}]`);
});
