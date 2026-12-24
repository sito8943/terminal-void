import { createContext } from "react";
import type { Change, Draft, Project, Result, StudioBackend } from "@/shared/lib";

export interface Studio {
  /** `undefined` until it is read the first time. */
  project: Project | undefined;
  /** Every text shows, and is written, in this language: `project.editing.lang`. */
  pickLang: (lang: string) => void;
  loadError: string | undefined;
  reload: () => void;
  /** Writes a change in the game's files. */
  save: (change: Change) => Promise<Result>;
  /** The change `undo` takes back. */
  last: Change | undefined;
  undo: () => Promise<void>;
  /** What was saved last. */
  status: string;
  drafts: Readonly<Record<string, Draft>>;
  /** `undefined` drops it. */
  changeDraft: (key: string, change: (draft: Draft | undefined) => Draft | undefined) => void;
  /** Starts the game; its address, if it opens in a tab. */
  play: () => Promise<string | undefined>;
  playsInTab: boolean;
  /** Puts or (with `null`) takes away the picture of a thing; `undefined` where pictures can't be written. */
  setPicture: StudioBackend["setPicture"];
}

export const StudioContext = createContext<Studio | null>(null);
