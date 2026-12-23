import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ACTIVATE_MESSAGE, ACTIVATE_TIMEOUT_MS } from "./constants";
import { createAppUpdates } from "./createAppUpdates";

const fakeWorker = () => Object.assign(new EventTarget(), { state: "installing", postMessage: vi.fn() });

function setup({ controlled = true, waiting = false } = {}) {
  const worker = fakeWorker();
  const registration = Object.assign(new EventTarget(), { waiting: waiting ? worker : null, installing: worker });
  const container = Object.assign(new EventTarget(), { controller: controlled ? {} : null, register: async () => registration });
  const reload = vi.fn();
  const updates = createAppUpdates(container as unknown as ServiceWorkerContainer, reload);
  const download = () => {
    registration.dispatchEvent(new Event("updatefound"));
    worker.state = "installed";
    worker.dispatchEvent(new Event("statechange"));
  };
  return { worker, container, reload, updates, download };
}

describe("createAppUpdates", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it("tells when a new version is downloaded", async () => {
    const { worker, updates, download } = setup();
    const onChange = vi.fn();
    updates.subscribe(onChange);
    await updates.start("sw.js");
    expect(updates.waiting()).toBeNull();
    download();
    expect(updates.waiting()).toBe(worker);
    expect(onChange).toHaveBeenCalledOnce();
    expect(worker.postMessage).not.toHaveBeenCalled();
  });

  it("finds one that was already waiting from another day", async () => {
    const { worker, updates } = setup({ waiting: true });
    await updates.start("sw.js");
    expect(updates.waiting()).toBe(worker);
  });

  it("says nothing on the first visit", async () => {
    const { worker, updates, download } = setup({ controlled: false });
    await updates.start("sw.js");
    download();
    expect(updates.waiting()).toBeNull();
    expect(worker.postMessage).toHaveBeenCalledWith(ACTIVATE_MESSAGE);
  });

  it("reloads once the new version takes over", async () => {
    const { worker, container, reload, updates } = setup({ waiting: true });
    await updates.start("sw.js");
    updates.apply();
    expect(worker.postMessage).toHaveBeenCalledWith(ACTIVATE_MESSAGE);
    expect(reload).not.toHaveBeenCalled();
    container.dispatchEvent(new Event("controllerchange"));
    vi.advanceTimersByTime(ACTIVATE_TIMEOUT_MS);
    expect(reload).toHaveBeenCalledOnce();
  });

  it("reloads anyway if it never answers", async () => {
    const { reload, updates } = setup({ waiting: true });
    await updates.start("sw.js");
    updates.apply();
    vi.advanceTimersByTime(ACTIVATE_TIMEOUT_MS);
    expect(reload).toHaveBeenCalledOnce();
  });
});
