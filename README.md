# Terminal Void

Text RPG with a terminal look, playable in the browser and on Android.
TypeScript port and continuation of the Python midterm
([m4-the-text-rpg-midterm](https://github.com/sito8943/m4-the-text-rpg-midterm)).

## Structure

```
packages/engine   pure game logic (no I/O) — step(state, action, rng) → { state, messages }
apps/web          React + Vite, terminal-style UI (also wrapped for Android)
apps/server       online mode (placeholder, later)
```

## Commands

```bash
pnpm install
pnpm dev        # web at http://localhost:5173
pnpm test       # engine tests
pnpm build
```

## Credits

This work includes material from the System Reference Document 5.2.1 (“SRD 5.2.1”) by Wizards of the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2.1 is licensed under the Creative Commons Attribution 4.0 International License, available at https://creativecommons.org/licenses/by/4.0/legalcode.
