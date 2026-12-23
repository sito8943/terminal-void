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

## What comes from D&D

Only material from the SRD 5.2.1 is used (see Credits). Its rules are also the reference when we balance the game.

| Part of the game | From the SRD | Our own |
|---|---|---|
| Dice | d20 attacks, critical hits on 20, NdS+B damage, skill checks | Dodge roll, check targets |
| Monsters | Kobold, Goblin, Wolf, Skeleton, Ghoul, Ogre, Troll, Lich | Slime and Orc; for now, the numbers of every monster |
| Groups | Several weak monsters that keep all their HP | Which groups appear in each area |
| Skills | Most names and ideas (Second Wind, Action Surge, Sneak Attack, Hunter's Mark...) | Volley and, for now, the numbers |
| Spells | Names and ideas (Magic Missile, Shield, Fireball...) | MP instead of spell slots and, for now, the numbers |
| Legendary weapons | Vorpal Sword, Oathbow, Dagger of Venom, Staff of the Magi | Their numbers |
| Shop | Weapons are bought back for half their price | Prices |

Step 5.10 of the [roadmap](ROADMAP.md) replaces most of "our own" numbers and turn rules with the ones in the SRD.

## Credits

This work includes material from the System Reference Document 5.2.1 (“SRD 5.2.1”) by Wizards of the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2.1 is licensed under the Creative Commons Attribution 4.0 International License, available at https://creativecommons.org/licenses/by/4.0/legalcode.
