import { expect, it } from "vitest";
import { withClasses } from "./rewards";

it("writes the classes of a reward, and no key for any class", () => {
  const reward = { do: "xp", share: 0.1, only: "casters" };
  const named = withClasses(reward, ["mage"]);
  expect(named).toEqual({ ...reward, classes: ["mage"] });
  expect(withClasses(named, ["mage", "bard"])).toEqual({ ...reward, classes: ["mage", "bard"] });
  expect(withClasses(named, [])).toEqual(reward);
});
