// The red error screen of the development build, from sito-file-browser. A render that throws unmounts React's tree and
// leaves a white window with no report; this overlay is plain DOM, outside React, so it still shows the message and stack.
// It can be closed only while the app is still there (its root has content): then the working studio is under it. If React
// unmounted everything, there is nothing to go back to: Reload. Cmd/Ctrl+Shift+E shows or hides it; Esc closes it.

const OVERLAY_ID = "tv-dev-error-overlay";
const SEPARATOR = "\n\n──────────\n\n";
const BUTTON_CSS = "background:#fff;color:#7a0010;border:0;border-radius:4px;padding:4px 12px;cursor:pointer;font:inherit;font-weight:600;";

const errors: string[] = [];
let dismissed = false;
let root: HTMLElement | null = null;

/** The app can be gone back to while its root still has something rendered. */
const isAlive = (): boolean => root !== null && root.childElementCount > 0;

const removeOverlay = (): void => document.getElementById(OVERLAY_ID)?.remove();

function button(label: string, onClick: () => void): HTMLButtonElement {
  const one = document.createElement("button");
  one.textContent = label;
  one.style.cssText = BUTTON_CSS;
  one.addEventListener("click", onClick);
  return one;
}

function render(): void {
  // Closed and the app is there: hidden. Closed but the app crashed: it stays.
  if (dismissed && isAlive()) {
    removeOverlay();
    return;
  }
  let overlay = document.getElementById(OVERLAY_ID);
  if (!overlay) {
    overlay = document.createElement("div");
    overlay.id = OVERLAY_ID;
    overlay.style.cssText =
      "position:fixed;inset:0;z-index:2147483647;background:rgba(90,0,16,0.97);color:#fff;" +
      "font:12px/1.5 ui-monospace,SFMono-Regular,Menlo,monospace;display:flex;flex-direction:column;padding:16px;gap:12px;";
    document.body.append(overlay);
  }
  overlay.textContent = "";
  const alive = isAlive();

  const header = document.createElement("div");
  header.style.cssText = "display:flex;align-items:center;justify-content:space-between;gap:12px;flex:0 0 auto;";
  const title = document.createElement("strong");
  title.style.fontSize = "14px";
  title.textContent = `⚠ Dev error${errors.length > 1 ? ` (${errors.length})` : ""}  ·  ${alive ? "Esc / ⇧⌘E to close" : "the studio crashed: reload"}`;
  const actions = document.createElement("div");
  actions.style.cssText = "display:flex;gap:8px;flex:0 0 auto;";
  actions.append(button("Reload", () => window.location.reload()));
  if (alive) {
    actions.append(
      button("Close", () => {
        dismissed = true;
        removeOverlay();
      }),
    );
  }
  header.append(title, actions);

  const body = document.createElement("pre");
  body.style.cssText = "margin:0;overflow:auto;flex:1 1 auto;white-space:pre-wrap;word-break:break-word;";
  body.textContent = errors.join(SEPARATOR);
  overlay.append(header, body);
}

function capture(message: string): void {
  errors.push(message);
  dismissed = false;
  render();
}

const stackOf = (reason: unknown): string => (reason instanceof Error ? (reason.stack ?? reason.message) : String(reason));

/** Shows every uncaught error and rejected promise over the app, in development only. `element` is where React renders it. */
export function installDevErrorOverlay(element: HTMLElement): void {
  if (!import.meta.env.DEV) return;
  root = element;
  window.addEventListener("error", (event) => capture(`ERROR: ${event.message}\n${event.error instanceof Error ? (event.error.stack ?? "") : ""}`));
  window.addEventListener("unhandledrejection", (event) => capture(`UNHANDLED: ${stackOf(event.reason)}`));
  window.addEventListener("keydown", (event) => {
    if (errors.length === 0) return;
    if ((event.metaKey || event.ctrlKey) && event.shiftKey && event.key.toLowerCase() === "e") {
      dismissed = !dismissed;
      render();
      return;
    }
    // Esc closes it; render keeps it while the app is gone.
    if (event.key === "Escape" && document.getElementById(OVERLAY_ID)) {
      dismissed = true;
      render();
    }
  });
}
