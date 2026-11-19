import { useState } from "react";
import { createGame, step } from "@terminal-void/engine";

export function App() {
  const [state, setState] = useState(createGame);

  return (
    <main className="terminal">
      <pre>{"> Welcome to the terminal void."}</pre>
      <pre>{`  turn: ${state.turn}`}</pre>
      <button
        onClick={() =>
          setState((s) => step(s, { type: "noop" }, Math.random).state)
        }
      >
        [1] Wait
      </button>
    </main>
  );
}
