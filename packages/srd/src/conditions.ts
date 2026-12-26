// The SRD's conditions as this engine's pieces. What a piece can't say is left out, and said.
import type { Condition } from "./source";
import type { Entry } from "./types";

interface Mapped {
  row: Readonly<Record<string, unknown>>;
  /** What it does, in the engine's words, for its description. */
  does: string;
  cut: readonly string[];
  /** Its battle lines: gained, resisted, ended, still on. */
  lines: Readonly<Record<"gain" | "resist" | "end" | "stays", string>>;
}

/** Each 2024 condition the engine can do something with; Exhaustion has levels, which nothing here has. */
export const CONDITIONS: Readonly<Record<string, Mapped>> = {
  blinded: {
    lines: { gain: "{target} is blinded!", resist: "{target} keeps their sight.", end: "{target} can see again.", stays: "{target} still can't see." },
    row: { attacksAgainst: "advantage", ownAttacks: "disadvantage", checks: "disadvantage", ends: ["save"] },
    does: "Attacks against it have advantage; its attacks and checks have disadvantage.",
    cut: ["Checks that need sight fail: here they only have disadvantage"],
  },
  charmed: {
    lines: { gain: "{target} is charmed!", resist: "{target} shakes off the charm.", end: "{target} is no longer charmed.", stays: "{target} is still charmed." },
    row: { cantAttack: true, ends: ["save", "damage"] },
    does: "It can't attack. Being hurt, or a save, ends it.",
    cut: ["It can't attack anyone, not only the charmer", "The charmer's advantage on social checks"],
  },
  deafened: {
    lines: { gain: "{target} is deafened!", resist: "{target} keeps their hearing.", end: "{target} can hear again.", stays: "{target} still can't hear." },
    row: { ends: ["save"] },
    does: "Nothing in battle: it can't hear.",
    cut: ["Checks that need hearing fail"],
  },
  frightened: {
    lines: { gain: "{target} is frightened!", resist: "{target} holds their nerve.", end: "{target} is no longer afraid.", stays: "{target} is still frightened." },
    row: { ownAttacks: "disadvantage", checks: "disadvantage", ends: ["save"] },
    does: "Its attacks and checks have disadvantage.",
    cut: ["Only while it sees what frightens it", "It can't move closer to it"],
  },
  grappled: {
    lines: { gain: "{target} is grappled!", resist: "{target} slips the grab.", end: "{target} breaks free.", stays: "{target} is still held." },
    row: { ownAttacks: "disadvantage", cantFlee: true, ends: ["save"] },
    does: "It can't flee, and its attacks have disadvantage. A Strength save against the grapple's DC frees it.",
    cut: ["Disadvantage only against others than the grappler", "Escaping is a check, not a save"],
  },
  incapacitated: {
    lines: { gain: "{target} is incapacitated!", resist: "{target} stays on their feet.", end: "{target} can act again.", stays: "{target} still can't act and loses the turn." },
    row: { skipsTurn: true, ends: ["save"] },
    does: "It loses its turns: no actions and no reactions.",
    cut: ["Concentration"],
  },
  invisible: {
    lines: { gain: "{target} vanishes from sight!", resist: "{target} stays in sight.", end: "{target} can be seen again.", stays: "{target} is still unseen." },
    row: { attacksAgainst: "disadvantage", ownAttacks: "advantage", ends: [{ turns: 10 }] },
    does: "Attacks against it have disadvantage; its attacks have advantage.",
    cut: ["Advantage on initiative", "Whoever sees invisible things"],
  },
  paralyzed: {
    lines: { gain: "{target} is paralyzed!", resist: "{target} fights off the paralysis.", end: "{target} can move again.", stays: "{target} is still paralyzed and loses the turn." },
    row: { attacksAgainst: "advantage", saves: { str: "fail", dex: "fail" }, skipsTurn: true, meleeCrits: true, ends: ["save"] },
    does: "It loses its turns and fails Strength and Dexterity saves; attacks against it have advantage, and hits from up close are critical.",
    cut: [],
  },
  petrified: {
    lines: { gain: "{target} turns to stone!", resist: "{target} resists the stone.", end: "{target} is flesh again.", stays: "{target} is still stone and loses the turn." },
    row: { attacksAgainst: "advantage", saves: { str: "fail", dex: "fail" }, skipsTurn: true, ends: ["save"] },
    does: "Turned to stone: it loses its turns and fails Strength and Dexterity saves; attacks against it have advantage.",
    cut: ["Resistance to all damage and immunity to poison", "It lasts until it is cured, not until a save"],
  },
  poisoned: {
    lines: { gain: "{target} is poisoned!", resist: "{target} resists the poison.", end: "{target} is no longer poisoned.", stays: "{target} is still poisoned." },
    row: { ownAttacks: "disadvantage", checks: "disadvantage", ends: ["save"] },
    does: "Its attacks and checks have disadvantage.",
    cut: [],
  },
  prone: {
    lines: { gain: "{target} is knocked prone!", resist: "{target} keeps their footing.", end: "{target} gets back up.", stays: "{target} is still down." },
    row: { attacksAgainst: { melee: "advantage", ranged: "disadvantage" }, ownAttacks: "disadvantage", ends: ["ownTurn"] },
    does: "Its attacks have disadvantage; attacks against it have advantage up close and disadvantage from afar. It stands up on its turn.",
    cut: [],
  },
  restrained: {
    lines: { gain: "{target} is restrained!", resist: "{target} slips the bonds.", end: "{target} breaks free.", stays: "{target} is still restrained." },
    row: { attacksAgainst: "advantage", ownAttacks: "disadvantage", saves: { dex: "disadvantage" }, cantFlee: true, ends: ["save"] },
    does: "It can't flee; attacks against it have advantage; its attacks and Dexterity saves have disadvantage.",
    cut: [],
  },
  stunned: {
    lines: { gain: "{target} is stunned!", resist: "{target} shakes off the blow.", end: "{target} comes to.", stays: "{target} is still stunned and loses the turn." },
    row: { attacksAgainst: "advantage", saves: { str: "fail", dex: "fail" }, skipsTurn: true, ends: ["save"] },
    does: "It loses its turns and fails Strength and Dexterity saves; attacks against it have advantage.",
    cut: [],
  },
  unconscious: {
    lines: { gain: "{target} falls unconscious!", resist: "{target} stays awake.", end: "{target} wakes up.", stays: "{target} is still out cold and loses the turn." },
    row: { attacksAgainst: "advantage", saves: { str: "fail", dex: "fail" }, skipsTurn: true, meleeCrits: true, ends: ["damage", "save"] },
    does: "It loses its turns and fails Strength and Dexterity saves; attacks against it have advantage and hits from up close are critical. Being hurt wakes it.",
    cut: ["It is also Prone"],
  },
};

/** It ends after some turns: its own, or with a save (the engine's limit). */
const lasts = ({ ends }: Readonly<Record<string, unknown>>): boolean => Array.isArray(ends) && ends.some((end) => end === "save" || typeof end === "object");

/** The ids of what the engine can do. */
export const CONDITION_IDS: readonly string[] = Object.keys(CONDITIONS);

const joined = (text: string | string[] | undefined): string => (Array.isArray(text) ? text.join(" ") : (text ?? "")).trim();

/** A condition of the SRD; none for one the engine can't do (Exhaustion). */
export function conditionOf({ index, name, description }: Condition): Entry | undefined {
  const mapped = CONDITIONS[index];
  if (!mapped) return undefined;
  return {
    id: index,
    row: mapped.row,
    // How long it lasts is a blank: the game fills it from the row, so the text can't disagree with it.
    text: { name, ...mapped.lines, description: lasts(mapped.row) ? `${mapped.does} It lasts {turns} turns at most.` : mapped.does },
    // The SRD's own words, without its bold headings' marks.
    brief: joined(description).replaceAll("**", ""),
    // Its saves name D&D's stats, but bring none: a game without a stats table has its own saves, and STR or DEX failing there does nothing.
    needs: [],
    cut: [...mapped.cut],
    tags: {},
  };
}
