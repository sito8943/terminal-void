import { STORAGE_KEYS } from "../../game";

export const SAVE_KEY = STORAGE_KEYS.save;

/** Where an unreadable save is copied, so the next save doesn't destroy it. */
export const CORRUPT_SAVE_KEY = STORAGE_KEYS.corruptSave;
