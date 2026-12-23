export type Obj = Record<string, unknown>;

export const isObj = (value: unknown): value is Obj => typeof value === "object" && value !== null && !Array.isArray(value);

export const obj = (value: unknown): Obj => (isObj(value) ? value : {});

/** The same object with each value changed. What isn't an object stays as it is. */
export const mapValues = (value: unknown, change: (inner: unknown, key: string) => unknown): unknown =>
  isObj(value) ? Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, change(inner, key)])) : value;
