import { expect, it } from "vitest";
import { serverOptions } from "./args.mjs";

it("reads the port and refuses what it doesn't know", () => {
  expect(serverOptions(["--port", "4500"]).port).toBe(4500);
  expect(() => serverOptions(["--port", "abc"])).toThrow("--port");
  expect(() => serverOptions(["--open"])).toThrow();
});
