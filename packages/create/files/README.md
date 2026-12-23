# {{name}}

A text RPG made with the Terminal Void engine. This project holds only the game: data, texts, pictures, sounds and `public/`.

```bash
pnpm install
pnpm check                                   # what is wrong in the data and the look
pnpm dev                                     # in the browser, updated as you edit
pnpm play --new --seed 1 new Ada diver       # in the terminal (classes of the starter: diver, lampkeeper)
pnpm studio                                  # a local page with everything the game has
pnpm typecheck && pnpm test
pnpm build                                   # the web app, in dist/: put it on any static host
```

## Where things are

| File in `src/` | What it has |
|---|---|
| `constants.ts` | Classes, weapons, spells, skills, items, enemies, shop, checks |
| `world.ts` | Areas, scenarios, rooms |
| `rules.ts` | The numbers of the rules |
| `look/` | Name, colors, texts, pictures, sounds, credits |

Keep two things:

- The checks `sneak` and `spot`: the rules ask for them.
- The SRD attribution in `look/credits.ts`: the rules come from the SRD, and its license asks for it, word for word.

The `id` in `look/app.ts` names the saved games and the offline cache. Never change it once people play.
