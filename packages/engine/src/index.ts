// Engine = pure game logic. No DOM, no console, no Math.random.
// UI and server call `step(state, action)` and render what comes back.

export type Rng = () => number; // returns [0, 1)

export interface GameState {
  turn: number;
}

export type Action = { type: "noop" };

export interface StepResult {
  state: GameState;
  messages: string[];
}

export function createGame(): GameState {
  return { turn: 0 };
}

export function step(state: GameState, action: Action, _rng: Rng): StepResult {
  switch (action.type) {
    case "noop":
      return { state: { ...state, turn: state.turn + 1 }, messages: [] };
  }
}
