import { ACTIVATE_MESSAGE, ACTIVATE_TIMEOUT_MS } from "./constants";
import type { AppUpdates } from "./types";

/** Follows the service worker: tells when a new version is ready and switches to it when asked. */
export function createAppUpdates(container: ServiceWorkerContainer, reload: () => void): AppUpdates {
  const listeners = new Set<() => void>();
  let ready: ServiceWorker | null = null;

  const announce = (worker: ServiceWorker) => {
    // Without a controller this page came straight from the network: it is the first visit or already the new version.
    if (!container.controller) return worker.postMessage(ACTIVATE_MESSAGE);
    ready = worker;
    listeners.forEach((listener) => listener());
  };

  return {
    start: async (script) => {
      const registration = await container.register(script);
      if (registration.waiting) announce(registration.waiting);
      const follow = () => {
        const worker = registration.installing;
        worker?.addEventListener("statechange", () => {
          if (worker.state === "installed") announce(worker);
        });
      };
      // Opening the page also looks for a new version: its download may have started before this code runs.
      follow();
      registration.addEventListener("updatefound", follow);
    },
    subscribe: (onChange) => {
      listeners.add(onChange);
      return () => listeners.delete(onChange);
    },
    waiting: () => ready,
    apply: () => {
      if (!ready) return;
      const timer = setTimeout(reload, ACTIVATE_TIMEOUT_MS);
      container.addEventListener(
        "controllerchange",
        () => {
          clearTimeout(timer);
          reload();
        },
        { once: true },
      );
      ready.postMessage(ACTIVATE_MESSAGE);
    },
  };
}
