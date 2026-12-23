# {{name}}

A text RPG made with the Terminal Void engine. This project holds only the game: data, texts, pictures, sounds and `public/`.
It starts as a full copy of Terminal Void, to change piece by piece.

```bash
pnpm install
pnpm check                                   # what is wrong in the data and the look
pnpm dev                                     # in the browser, updated as you edit
pnpm play --new --seed 1 new Ada human mage  # in the terminal (name, race, class)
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
| `look/` | Name, colors, texts (English and Spanish), pictures, sounds, credits, and how the menus look |

Only one language? Delete the folder of the other in `look/texts/`, and take it out of `look/index.ts`.
The icon and the font are in `public/`; their names, in `look/app.ts`.

Keep two things:

- The checks `sneak` and `spot`: the rules ask for them.
- The SRD attribution in `look/credits.ts`: the rules come from the SRD, and its license asks for it, word for word.

The `id` in `look/app.ts` names the saved games and the offline cache. Never change it once people play.
