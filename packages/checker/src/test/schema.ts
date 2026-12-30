// Just enough of JSON schema to try the one of the rules.

import { isObj, obj, type Obj } from "../data";

const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

/** Whether a value fits a schema. `root`: where its `$ref`s are. */
export function fits(value: unknown, schema: Obj, root: Obj = schema): boolean {
  const ok = (one: unknown, inner: unknown): boolean => fits(one, obj(inner), root);
  const count = (list: unknown): number => (list as unknown[]).filter((one) => ok(value, one)).length;
  const tests: Record<string, (rule: never) => boolean> = {
    $ref: (ref: string) => ok(value, obj(root.$defs)[ref.slice("#/$defs/".length)]),
    const: (one: unknown) => same(value, one),
    enum: (list: unknown[]) => list.some((one) => same(value, one)),
    type: (name: string) => ({ object: isObj(value), array: Array.isArray(value), string: typeof value === "string", number: typeof value === "number", integer: Number.isInteger(value) })[name] === true,
    pattern: (text: string) => typeof value !== "string" || new RegExp(text).test(value),
    minLength: (least: number) => typeof value !== "string" || value.length >= least,
    minimum: (least: number) => Number(value) >= least,
    maximum: (most: number) => Number(value) <= most,
    exclusiveMinimum: (least: number) => Number(value) > least,
    minItems: (least: number) => !Array.isArray(value) || value.length >= least,
    minProperties: (least: number) => Object.keys(obj(value)).length >= least,
    items: (inner: Obj) => !Array.isArray(value) || value.every((one) => ok(one, inner)),
    required: (names: string[]) => names.every((name) => name in obj(value)),
    dependentRequired: (table: Record<string, string[]>) => Object.entries(table).every(([name, others]) => !(name in obj(value)) || others.every((other) => other in obj(value))),
    allOf: (list: unknown[]) => count(list) === list.length,
    anyOf: (list: unknown[]) => count(list) > 0,
    oneOf: (list: unknown[]) => count(list) === 1,
    not: (inner: Obj) => !ok(value, inner),
    properties: () => true,
  };
  const members = Object.entries(obj(value)).every(([name, one]) => {
    const own = obj(schema.properties)[name];
    const like = Object.entries(obj(schema.patternProperties)).filter(([pattern]) => new RegExp(pattern).test(name));
    if (own !== undefined) return ok(one, own);
    if (like.length > 0) return like.every(([, inner]) => ok(one, inner));
    return schema.additionalProperties === undefined || (schema.additionalProperties !== false && ok(one, schema.additionalProperties));
  });
  return members && Object.entries(schema).every(([word, rule]) => tests[word]?.(rule as never) ?? true);
}
