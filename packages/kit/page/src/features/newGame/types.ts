export interface NewGameInput {
  id: string;
  name: string;
  /** A few things so it plays at once; without, it comes empty. */
  prefab: boolean;
}

/** What making it said: done, or what is wrong with the name or id, or why it failed. */
export type NewGameAnswer = { ok: true } | { ok: false; problems?: { id?: string; name?: string }; error?: string };
