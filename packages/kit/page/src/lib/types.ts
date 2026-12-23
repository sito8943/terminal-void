export type Path = readonly string[];
export type TextValue = string | string[];

export interface Problem {
  level: "error" | "warning";
  where: string;
  message: string;
}

/** A text of the game with what each language says there: `null` if nothing yet. */
export interface TextRow {
  path: Path;
  blanks: readonly string[];
  values: Record<string, TextValue | null>;
}

export type Show = "text" | "both" | "icon";

/** An option as look.json has it, in parts. */
export interface OptionParts {
  show?: string | undefined;
  wide?: boolean | undefined;
  icon?: readonly string[] | undefined;
}

/** `null`: look.json doesn't say it. */
export interface Menus {
  options: Record<string, unknown> | null;
  campOnly: string[] | null;
  autoSave: boolean | null;
  colors: Record<string, unknown>;
  icons: Record<string, readonly string[]>;
  keepText: readonly string[];
  campOptions: readonly string[];
}

export interface DataTable {
  name: string;
  columns: string[];
  rows: { id: string; name: string; cells: string[] }[];
}

/** What the studio's server tells of the game. */
export interface Project {
  name: string;
  tables: DataTable[];
  settings: [string, string][];
  rules: [string, string][];
  problems: Problem[];
  editing: { langs: string[]; texts: TextRow[]; menus: Menus | null };
}

/** In `value` and `was`, `null` is "nothing there". */
export interface Change {
  file: string;
  path: Path;
  value: unknown;
  was: unknown;
  /** What it is called when it is undone. */
  label: string;
}

/** `conflict`: the file changed meanwhile, and says `now`. */
export type Result = { ok: true } | { ok: false; error: string; conflict: boolean; now?: unknown };

/** What is written and not saved yet. `now`: what the file says, if it changed meanwhile. */
export interface Draft {
  text: string;
  was: TextValue | null;
  now?: TextValue | null;
}

export type ViewId = "texts" | "menus" | "data" | "checker";

export interface ViewProps {
  project: Project;
  /** The kind of text in the address. */
  group: string | undefined;
}
