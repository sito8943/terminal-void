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
  /** Under a page that keeps its changes until its Save: the studio that writes them in the files at once. */
  files?: Studio;
  /** The change `undo` takes back. */
  last: Change | undefined;
  undo: () => Promise<void>;
  /** The change `redo` does again: the last one undone, until a new change. */
  next: Change | undefined;
  redo: () => Promise<void>;
  drafts: Readonly<Record<string, Draft>>;
  /** `undefined` drops it. */
  changeDraft: (key: string, change: (draft: Draft | undefined) => Draft | undefined) => void;
  /** Starts the game; its address, if it opens in a tab. */
  play: () => Promise<string | undefined>;
  playsInTab: boolean;
  /** Puts or (with `null`) takes away the picture of a thing; `undefined` where pictures can't be written. */
  setPicture: StudioBackend["setPicture"];
  /** Puts a song; `undefined` where songs can't be written. */
  setSong: StudioBackend["setSong"];
  /** Each field saves by itself; off, a page holds its changes until Save. */
  autoSave: boolean;
  setAutoSave: (isOn: boolean) => void;
  /** Back to where another game is picked; `undefined` where there is no such place. */
  leave: StudioBackend["leave"];
  openLink: StudioBackend["openLink"];
}

export const StudioContext = createContext<Studio | null>(null);
