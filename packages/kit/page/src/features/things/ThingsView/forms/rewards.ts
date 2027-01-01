/** The gifts and rewards a form can add: how each one starts, and who it is for. */
export type Reward = Readonly<Record<string, unknown>>;
export type RewardKind = "loot" | "mana" | "xp";
export const REWARD_KINDS: readonly RewardKind[] = ["loot", "mana", "xp"];
export const REWARD_ONLY = ["casters", "others"] as const;

/** Each kind starts small; the rest is for the maker to change. */
export const firstReward = (kind: RewardKind, item: string | undefined): Reward => (kind === "loot" ? { do: "loot", item: item ?? "", itemFrom: 1, gold: "1d6" } : kind === "mana" ? { do: "mana", sides: 4 } : { do: "xp", share: 0.1 });

/** Everyone is the same as not saying it. */
export const withOnly = (reward: Reward, only: string): Reward => Object.fromEntries([...Object.entries(reward).filter(([key]) => key !== "only"), ...(only === "" ? [] : [["only", only]])]);

/** No class is the same as any, so it isn't written. */
export const withClasses = (reward: Reward, classes: readonly string[]): Reward => Object.fromEntries([...Object.entries(reward).filter(([key]) => key !== "classes"), ...(classes.length === 0 ? [] : [["classes", classes]])]);

export const numberOf = (value: unknown): number | null => (typeof value === "number" ? value : null);
