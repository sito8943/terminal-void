// Sends each change to the studio, which writes it in the game's files, and remembers them to undo.

const undone = [];
const listeners = new Set();
export const onHistory = (listener) => listeners.add(listener);
const tell = () => listeners.forEach((listener) => listener(undone.at(-1)));

/** `ok`, or the `error` and, if the file changed meanwhile, what it says `now`. */
async function send(change) {
  try {
    const response = await fetch("api/edit", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(change),
    });
    if (response.ok) return { ok: true };
    return { ok: false, conflict: response.status === 409, ...(await response.json()) };
  } catch {
    return { ok: false, error: "The studio is not running, so nothing was saved. Start it again with: pnpm studio" };
  }
}

// One at a time, in order: two changes to the same place would not see each other.
let queue = Promise.resolve();
const inOrder = (task) => (queue = queue.then(task, task));

/** `label`: what the undo button calls it. */
export const save = ({ label, ...change }) =>
  inOrder(async () => {
    const result = await send(change);
    if (result.ok) {
      undone.push({ label, ...change });
      tell();
    }
    return result;
  });

/** Takes the last change back. The change that was undone is in the result. */
export const undo = () =>
  inOrder(async () => {
    const last = undone.pop();
    tell();
    if (!last) return { ok: true };
    return { ...(await send({ ...last, value: last.was, was: last.value })), undone: last };
  });
