import { useState, type ReactNode } from "react";
import { createGame, createRng, step, validateName, type Action, type GameState } from "@terminal-void/engine";
import { SaveManager } from "../../lib/managers";
import { SCREENS, type Screen } from "../../lib/screens";
import { BATTLE_ROOT, buildView, matchCommand, type BattleMenu, type Effect, type Option } from "../../views";
import { useLocale } from "../LocaleProvider";
import { useSettings } from "../SettingsProvider";
import { GameContext } from "./GameContext";
import type { GameContextValue, HistoryEntry, HistoryLine } from "./types";
import { appendHistory, echo, engineLine, feedbackLine, loadFeedback, randomSeed } from "./utils";

/** Owns the game session: engine state, RNG, UI screen, history and saving. */
export function GameProvider({ children }: { children: ReactNode }) {
  const { t } = useLocale();
  const { settings } = useSettings();
  const [saveManager] = useState(() => new SaveManager());
  const [rng] = useState(() => createRng(randomSeed()));
  const [loaded] = useState(() => saveManager.load());
  const [game, setGame] = useState<GameState>(() => (loaded.status === "ok" ? loaded.state : createGame()));
  const [screen, setScreen] = useState<Screen>(SCREENS.title);
  const [battleMenu, setBattleMenu] = useState<BattleMenu>(BATTLE_ROOT);
  const [draftName, setDraftName] = useState("");
  const [history, setHistory] = useState<HistoryLine[]>(() => appendHistory([], loadFeedback(loaded)));

  const view = buildView(t, game, screen, settings.dice, battleMenu);
  const print = (...entries: HistoryEntry[]) => setHistory((h) => appendHistory(h, entries));

  // Uses the current render's `game`, not a state updater: StrictMode would run updaters twice
  // and consume the RNG twice.
  const dispatch = (action: Action): GameState => {
    const result = step(game, action, rng);
    setGame(result.state);
    print(...result.messages.map(engineLine));
    return result.state;
  };

  const save = (state: GameState) => {
    print(saveManager.save(state) ? feedbackLine("saved", {}, "good") : feedbackLine("saveFailed", {}, "error"));
  };

  const run = (effect: Effect) => {
    switch (effect.kind) {
      case "go":
        return setScreen(effect.screen);
      case "action": {
        setBattleMenu(BATTLE_ROOT);
        const next = dispatch(effect.action);
        if (effect.then && next !== game) setScreen(effect.then);
        return;
      }
      case "battleMenu":
        return setBattleMenu(effect.menu);
      case "continue":
        return setScreen(game.character ? SCREENS.menu : SCREENS.name);
      case "newGame":
        return setScreen(game.character ? SCREENS.confirmNew : SCREENS.name);
      case "create": {
        const next = dispatch({ type: "newGame", name: draftName, classKey: effect.classKey });
        if (next.character && next !== game) {
          save(next);
          setScreen(SCREENS.menu);
        }
        return;
      }
      case "save":
        return save(game);
    }
  };

  const choose = (option: Option) => {
    // Moving through the battle menus is not a move: only the final choice goes to the history.
    if (option.effect.kind !== "battleMenu") print(echo((option.echo ?? option.label).trim()));
    run(option.effect);
  };

  const submitName = (text: string) => {
    const name = text.trim();
    print(echo(name));
    const error = validateName(name);
    if (error) return print(engineLine(error));
    setDraftName(name);
    setScreen(SCREENS.class);
  };

  const submit = (text: string) => {
    if (view.prompt === "name") return submitName(text);
    if (!text.trim()) return;
    const option = matchCommand(view, text);
    if (option) choose(option);
    else print(echo(text.trim()), feedbackLine("invalidChoice", {}, "error"));
  };

  const value: GameContextValue = { game, view, history, choose, submit };
  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}
