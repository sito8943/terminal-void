import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  createGame,
  createRng,
  step,
  validateName,
  type Action,
  type GameState,
  type Message,
  type Tone,
} from "@terminal-void/engine";
import { loadSave, writeSave } from "./storage";
import { buildView, matchOption, type Effect, type Option, type Screen } from "./views";

const HISTORY_LIMIT = 300;

const randomSeed = () => crypto.getRandomValues(new Uint32Array(1))[0] ?? 1;

export function App() {
  const rng = useRef(createRng(randomSeed()));
  const [game, setGame] = useState<GameState>(() => loadSave() ?? createGame());
  const [screen, setScreen] = useState<Screen>("title");
  const [draftName, setDraftName] = useState("");
  const [history, setHistory] = useState<Message[]>(() =>
    game.character ? [{ text: `Game data loaded: character name is ${game.character.name}`, tone: "good" }] : [],
  );
  const [input, setInput] = useState("");
  const bottom = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const view = buildView(game, screen);

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "end" });
  }, [history, view.title]);

  const print = (...messages: Message[]) =>
    setHistory((h) => [...h, ...messages].slice(-HISTORY_LIMIT));

  const say = (text: string, tone: Tone = "info") => print({ text, tone });

  const dispatch = (action: Action): GameState => {
    const result = step(game, action, rng.current);
    setGame(result.state);
    print(...result.messages);
    return result.state;
  };

  const save = (state: GameState) => {
    if (writeSave(state)) say("Game data saved.", "good");
    else say("Could not save (storage unavailable).", "error");
  };

  const run = (effect: Effect) => {
    switch (effect.kind) {
      case "go":
        setScreen(effect.screen);
        return;
      case "action":
        dispatch(effect.action);
        return;
      case "continue":
        setScreen(game.character ? "menu" : "name");
        return;
      case "newGame":
        setScreen(game.character ? "confirmNew" : "name");
        return;
      case "create": {
        const next = dispatch({ type: "newGame", name: draftName, classKey: effect.classKey });
        if (next.character) {
          save(next);
          setScreen("menu");
        }
        return;
      }
      case "save":
        save(game);
        return;
    }
  };

  const choose = (option: Option) => {
    print({ text: `> ${option.label.trim()}`, tone: "info" });
    run(option.effect);
    setInput("");
    inputRef.current?.focus();
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (view.prompt === "name") {
      const name = input.trim();
      const error = validateName(name);
      print({ text: `> ${name}`, tone: "info" });
      setInput("");
      if (error) return say(error, "error");
      setDraftName(name);
      setScreen("class");
      return;
    }
    const option = matchOption(view.options, input);
    if (option) choose(option);
    else if (input.trim()) {
      say("Invalid choice.", "error");
      setInput("");
    }
  };

  return (
    <main className="terminal">
      <section className="history" aria-live="polite">
        {history.map((m, i) => (
          <pre key={i} className={`tone-${m.tone}${m.text.startsWith("> ") ? " echo" : ""}`}>
            {m.text}
          </pre>
        ))}
      </section>

      <section className={`panel tone-border-${view.tone}`}>
        <h1 className={`tone-${view.tone}`}>{view.title}</h1>
        {view.lines.map((line, i) => (
          <pre key={i}>{line}</pre>
        ))}
        <ol className="options">
          {view.options.map((option, i) => (
            <li key={i}>
              <button type="button" onClick={() => choose(option)}>
                [{i + 1}] {option.label}
              </button>
            </li>
          ))}
        </ol>
      </section>

      <form className="prompt" onSubmit={submit}>
        <span aria-hidden>{">"}</span>
        <input
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={view.prompt === "name" ? "Your name" : "Number or command"}
          aria-label={view.prompt === "name" ? "Character name" : "Command"}
          autoFocus
          autoComplete="off"
          spellCheck={false}
        />
      </form>
      <div ref={bottom} />
    </main>
  );
}
