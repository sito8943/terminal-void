# Names, NPCs and sparring

Status: done — all four steps.

## Goal

Three parts that build on each other:

1. **Names**: a game has a dictionary of names, by race and gender, to name characters it makes up.
2. **NPCs**: people who stand in rooms, talk, and may sell or give items (the headmaster, an instructor, a merchant). They are
   not fought.
3. **Sparring**: in some rooms (Beyond the World's Sparring Arena) the hero can fight another hero, made up for each fight:
   race, class, gender, level and name picked with the game's RNG (seeded, so a fight can be replayed). What losing costs is
   up to the game.

## Decisions (to confirm before step 1)

### Names

- **Data**: `data/names.json`, optional. By race, then gender, then a list; `any` at each level for the rest:
  `{ "elf": { "female": ["Aelin"], "male": ["Thalion"], "any": ["Sylas"] }, "any": { "any": ["Robin"] } }`.
- **Picking**: race + gender's list, plus race `any`; if both are empty, `any.<gender>` plus `any.any`. A subrace looks in its own
  row first, then its race's. No list at all: the made-up character has no name and the game shows its race and class
  ("Elf Wizard").
- Names are not translated: they live in `data/`, not `texts/`.
- **Engine**: `nameFor(game, race, gender, rng)`; tests with a fixed RNG.
- **Studio**: a **Names** page: one card per race (and "Any race"), with a list per gender. Words only, no pictures.

### NPCs

- **Data**: `data/npcs.json`, one row per NPC: `{ "room": "headmaster_s_office", "race"?, "gender"?, "class"?, "shop"?: [...item ids], "gives"?: [...] }`.
  - `room`: where it stands. One room may have several NPCs.
  - `shop`: what it sells, with the usual prices. If any NPC has a shop, the shop is only where they are (the menu's Shop option
    shows in their room, as "Trade with <name>"). With no NPC shop, the shop stays where it is today (everywhere): old games don't change.
  - `gives`: items (or gold) it gives once, the first time you talk to it, like a feature's rewards (`FeatureReward`).
- **Texts**: `content.npcs.<id>`: `name` (if missing, one from the name dictionary, picked once from the NPC's id so it never
  changes), `description`, and `lines`: what it says, one picked each time you talk (later: lines that depend on the hero's level
  or what was given).
- **Pictures**: `pictures/npcs/<id>.<type>`, optional, a portrait; shown when talking.
- **Game**: in a room with NPCs, one option per NPC: "Talk to <name>" (same as a typed command). Talking shows a line; then, if it
  has one, "Trade" and what it gives.
- **Save**: which NPCs already gave their items (`state.given`), so it isn't given twice. Old saves: none given.

### Sparring

- **Data**: a room says `spar: { "levels"?: [min, max], "onLoss"?: "keep" | "respawn", "xpShare"?: number }`.
  - `levels`: the opponent's level, relative to the hero's (default `[0, 0]`: the same level).
  - `onLoss`: `"keep"` (default): the fight ends at 0 HP, the hero stays in the room with 1 HP and keeps everything.
    `"respawn"`: a normal defeat.
  - `xpShare`: share of the XP the hero needs for their next level that a win gives, rounded down (default 0.1). No gold. (Changed from "the XP a monster of that level would give": a made-up hero has no XP reward of its own.)
- **Opponent**: a race the game lets you play, a class, a gender, a name from the dictionary; stats, skills, spells and starting
  items built the same way as the hero's (`createCharacter`), then turned into a foe for battle. All from the battle's RNG.
- **Game**: in a room with `spar`, an option "Spar" (typed: `spar`). The battle is the usual one; the end follows `onLoss`.
- **Defaults in `rules.json`?** No: the defaults above are in the engine and the docs; a room says what differs.

## Steps

1. **Names** (done): engine (`nameFor`), loader (`names.json` optional), checker (races and genders exist, lists of strings, no empty
   names), studio Names page, docs (GUIDE, README).
2. **NPCs, standing and talking** (done; no portrait in the log yet, rooms don't list their NPCs in the studio): data + texts + pictures, engine (talk action, lines picked with RNG, `gives` once), web
   (options, en + es), checker, studio (NPCs page with picture and tabs; an NPC's room picked from the map), docs.
3. **NPC shops** (done): `shop` on an NPC; engine (`shopHere`, `shopOffers(c, room)`, `error.noShopHere`) and web move the shop to their rooms when some NPC has one (several shop NPCs in a room: the union of their lists); checker; studio Shop tab.
4. **Sparring** (done): `spar` on a room, opponent made from race/class/gender/name, battle end by `onLoss`, XP by `xpShare`;
   web option; studio fields in the room dialog; checker; docs. Done as `sparOpponent` (`packages/engine/src/spar`): the opponent is an
   `Enemy` with `id: "spar"` and a `hero` field (name, race, class, gender, level), named in messages by its name or by a `fighter` ref (race + class).

Each step: own branch and PR, tests with a fixed RNG, en + es.

## Open

- Can an NPC also be a sparring opponent (a fixed one, "spar with the instructor")? Not in this plan: NPCs are not fought.
- Lines that depend on the hero (level, class, quests): after step 2, if wanted.
