# Terminal Void

Text RPG with a terminal look, playable in the browser and on Android.
TypeScript port and continuation of the Python midterm
([m4-the-text-rpg-midterm](https://github.com/sito8943/m4-the-text-rpg-midterm)).

## Structure

```
packages/engine   pure rules (no I/O, no content) — step(game, state, action, rng) → { state, messages }
games/terminal-void  the game as data (monsters, spells, map, numbers) and its look (texts, colors, pictures, font, icons)
games/drowned-bell   a second, tiny game: proof that the engine plays another world
packages/look     types of a game's look
packages/checker  explains the mistakes in a game's data and look
apps/web          React + Vite, terminal-style UI (also wrapped for Android)
apps/server       online mode (placeholder, later)
```

## Requirements

- Node ^22.13 (`.nvmrc`)
- pnpm 10.12, through corepack (`corepack enable`; the version is the `packageManager` field)
- No environment variables
- Rust, only for the desktop studio (`apps/studio`, Tauri 2)

## Commands

```bash
pnpm install
pnpm dev        # web at http://localhost:5173
pnpm play       # the same game in the terminal
pnpm test       # tests of every package
pnpm build
pnpm check-game            # mistakes in every game's data
pnpm --silent game-rules   # how to write skills and spells, for you or an AI (games/EFFECTS.md)
pnpm upgrade-game <name>   # brings the skills and spells of an older game to how they are now
GAME=drowned-bell pnpm dev # another game (also build and play)
```

To make your own game, see [games/GUIDE.md](games/GUIDE.md).

### The desktop studio

```bash
pnpm studio:dev    # opens the studio's window; pick a game's folder (games/terminal-void, games/drowned-bell or your own)
pnpm studio:build  # the app and its .dmg in apps/studio/src-tauri/target/release/bundle
```

Releases: set the version in `apps/studio/src-tauri/tauri.conf.json`, `Cargo.toml` and `package.json`, then push a tag
`studio-vX.Y.Z`. Pushing the tag releases nothing: start it by hand with
`gh workflow run studio-macos.yml --ref studio-vX.Y.Z`. GitHub Actions then builds both .dmgs (Apple Silicon, Intel) into a draft release, to publish by hand.
They aren't signed yet: the first time, open the app with right-click → Open.

### Play in the terminal

`pnpm play` shows the same screens and takes the same commands as the web: a number or the start of an option. `0` or `exit` leaves from any screen.
The game is kept after every command, apart from the one in the browser.

```bash
pnpm play                            # go on with the kept game
pnpm play --new --lang es            # start again, in Spanish
pnpm play --new --seed 7 new human female mage Ada   # type several commands at once and finish (good for scripts and AI agents)
pnpm play --file other.json          # keep another game somewhere else
```

The same seed and the same commands always give the same game.

`walk` asks where to: follow it with a number (`walk 1`), or type the room from the menu (`"walk to <room>"`, or just its name).

### Install it and play without internet

`pnpm build` leaves an installable web app in `apps/web/dist`, ready for any static hosting with HTTPS. Open it once with internet and the
whole game (under 1 MB) stays on the device. To install it: "Install app" in Chrome on Android, or Share → "Add to Home Screen" in Safari on iPhone.
The game is saved on each device.
When a new version is published, the game offers to update the next time it is open with internet.

It is published by hand on Firebase Hosting (https://sito-terminal-void.web.app), from an updated `main`:

```bash
pnpm build && firebase deploy --only hosting
```

## What comes from D&D

Only material from the SRD 5.2.1 is used (see Credits). Its rules are also the reference when we balance the game.

| Part of the game | From the SRD | Our own |
|---|---|---|
| Turns | Initiative, action, bonus action, reaction, surprise, advantage and disadvantage | Reactions work by themselves; skill uses come back after each battle |
| Attacks | d20 + bonus against AC, critical hits, spell saves | No distances: an area spell reaches everyone, or the first two |
| Monsters | HP, AC, attacks, saves and XP of Goblin, Goblin Minion, Kobold, Wolf, Skeleton, Ghoul, Ogre, Troll and Wight | Slime and Orc; gold; which groups appear; some special rules are left out |
| Heroes | HP, proficiency and ability bonuses of the Fighter, Ranger, Rogue and Wizard | Armor by level, one main ability for everything |
| Races | Dwarf: +1 HP per level (Dwarven Toughness) | Elf and orc bonuses; the rest of what races do in D&D is left out |
| Skills | Second Wind, Action Surge, Improved Critical, Extra Attack, Hunter's Mark, Colossus Slayer, Multiattack Defense, Sneak Attack, Steady Aim, Uncanny Dodge, Reliable Talent | Hide as a bonus action from level 1; Hunter's Mark costs nothing |
| Spells | Fire Bolt, Magic Missile, Shield, Sleep, Burning Hands, Scorching Ray, Vampiric Touch, Fireball, Blight, Cone of Cold | MP instead of spell slots; Sleep simplified; a dart or ray whose target has fallen goes to the next enemy |
| Weapons | Damage dice, +1 to +3 bonuses, each class only uses the ones it is trained with, names of the legendary ones (Vorpal Sword, Oathbow, Dagger of Venom, Staff of the Magi) | Twin Daggers, Shadow Blade, the special staffs, and the legendary numbers |
| Potions, rest, shop | Healing dice, hit dice, selling for half the price | Prices, camp and its ambushes |
| Levels | XP table up to level 20 | Only a third of that XP is needed |

The full numbers are in the [roadmap](ROADMAP.md).

## Credits

This work includes material from the System Reference Document 5.2.1 (“SRD 5.2.1”) by Wizards of the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2.1 is licensed under the Creative Commons Attribution 4.0 International License, available at https://creativecommons.org/licenses/by/4.0/legalcode.
