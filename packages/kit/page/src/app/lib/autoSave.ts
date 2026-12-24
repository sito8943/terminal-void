const KEY = "terminal-void-studio:auto-save";

/** Whether forms save each field by themselves, as picked the last time: off until the maker turns it on. */
export function readAutoSave(): boolean {
  try {
    return window.localStorage.getItem(KEY) === "true";
  } catch (error) {
    console.warn("The auto-save setting could not be read.", error);
    return false;
  }
}

/** A browser that keeps nothing only forgets it when the page is closed. */
export function keepAutoSave(isOn: boolean): void {
  try {
    window.localStorage.setItem(KEY, String(isOn));
  } catch (error) {
    console.warn("The auto-save setting could not be kept.", error);
  }
}
