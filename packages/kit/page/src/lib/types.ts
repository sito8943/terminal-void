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

export interface RoomData {
  scenario: string;
  exits: readonly string[];
  feature?: string;
  boss?: string;
}

export type Point = readonly [number, number];
export type Places = Readonly<Record<string, Point>>;

export interface GameMap {
  rooms: Readonly<Record<string, RoomData>>;
  scenarios: Readonly<Record<string, { area: string }>>;
  areas: readonly string[];
  features: readonly string[];
  /** The enemies that can wait in a room. */
  bosses: readonly string[];
  startRoom: string | null;
  /** Where the maker put the rooms, if they moved any. */
  places: Places | null;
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
  /** A `null` part: its files can't be read. `mainLang`: the one players start with. */
  editing: { langs: string[]; mainLang: string | null; texts: TextRow[]; menus: Menus | null; map: GameMap | null };
}

/** In `value` and `was`, `null` is "nothing there". */
export interface Edit {
  file: string;
  path: Path;
  value: unknown;
  was: unknown;
}

/** What is saved, and undone, together. */
export interface Change {
  edits: readonly Edit[];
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

export type ViewId = "map" | "texts" | "menus" | "data" | "checker";

export interface ViewProps {
  project: Project;
  /** What is open in it, from the address: a room, a kind of text. */
  item: string | undefined;
}
