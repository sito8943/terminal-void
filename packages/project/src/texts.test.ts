import { expect, it } from "vitest";
import { textRows } from "./texts";

it("a wanted name a language writes as { name, description } is its two texts, not one row with the table", () => {
  const texts = { en: { content: { enemyTypes: { fiend: { name: "Fiend", description: "Of the lower planes." }, beast: "Beast" } } } };
  const wanted = [["content", "enemyTypes", "fiend"], ["content", "enemyTypes", "beast"], ["content", "enemyTypes", "ooze"]];
  const rows = textRows(texts, wanted, () => []);
  expect(rows.map(({ path, values }) => [path.join("."), values.en])).toEqual([
    ["content.enemyTypes.fiend.name", "Fiend"],
    ["content.enemyTypes.fiend.description", "Of the lower planes."],
    ["content.enemyTypes.beast", "Beast"],
    ["content.enemyTypes.ooze", null],
  ]);
});
