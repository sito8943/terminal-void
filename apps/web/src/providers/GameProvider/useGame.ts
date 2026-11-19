import { useContext } from "react";
import { GameContext } from "./GameContext";
import type { GameContextValue } from "./types";

export function useGame(): GameContextValue {
  const value = useContext(GameContext);
  if (!value) throw new Error("useGame must be used inside <GameProvider>");
  return value;
}
