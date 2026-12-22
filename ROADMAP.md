# Terminal Void — roadmap and status

Moved out of CLAUDE.md to save tokens. Read when planning a step or checking what is already built.

## Roadmap (in order)

0. Port the current Python game to the engine (character, enemies, combat, explore, level up, save).
   0.5. i18n: engine emits message keys + content ids; web translates (en, es).
1. Dice 🎲 for explore (treasure / combat / surprise attack), attack, dodge, miss, turn order.
   1.5. Slow print: history types out like the Python `slow_print` (30 ms/char); Enter/click skips.
   1.6. Keyboard: ↑/↓ move the option highlight, Enter picks it; auto-scroll pauses when the reader scrolls up.
   1.7. Damage & healing dice: weapons roll NdS+B (avg ≈ Python flat), crit doubles the weapon roll, potions 4d6+16.
   1.8. Panel slow print: the screen panel types its text after the history (again when it changes), then shows
   the options; Enter/arrow/click skips history and panel.
   1.9. Pinned panel: screen panel + prompt pinned at the bottom; history scrolls in its own box above.
2. Rest: no heal after battle; rolls during and after rest.
   2.5. Camp: make camp → rest as many turns as you dare (ambush risk grows each turn) → break camp.
   2.6. Dice details: every roll carries its thresholds; web shows/hides them per category (settings, all on).
3. Areas → scenarios → rooms; player picks where to walk from the scenario's options.
4. Monster groups, mixed types.
   4.0. Area enemy pools: each area has its own enemies.
   4.0.5. Enemy balance: beatable orc, levelling up helps the hero.
   4.1. Groups: several enemies per battle, mixed types from the area's pool, pick a target.
5. More weapons and casters.
   5.1. Class weapons: hunters crit more often, rogues dodge more.
   5.2. Casters (MP finally used).
   5.3. Class skills for warrior, hunter and rogue (ideas from the D&D SRD 5.2.1, CC-BY-4.0).
   5.3.5. Battle menus: pick the move, then the enemy.
   5.4. More mage spells from the SRD (Magic Missile, Burning Hands, Shield, Sleep), learned by level.
   5.5. Skill checks: d20 rolls in rooms (sneak past, spot an ambush, force a door).
6. ASCII portrait builder for the character; ASCII portraits for monsters.
7. Settings screen: language (i18n en/es in place), text speed incl. instant (slow print in place, `CHAR_DELAY_MS`), dice detail toggles
   per category (`SettingsProvider.setDiceVisible` in place). UI sound (consider `sito-sound-provider` in `../sito-sound-provider`).
8. Remove classes: pick a skill on level up, build your own character.
9. Online mode: players in the same scenario can meet.
10. Android: wrap web build (PWA or WebView like the midterm APK).

## Status

Step 0 done (2026-11-19): Python game ported 1:1 (balance included).

- Engine: one folder per domain (`character`, `game`, `explore`, `battle`, `inventory`, `shop`, `save`, `step`…),
  balance in `src/data`. Save = own JSON v1 + imports Python `game_data.json`. 49 tests.
- Not ported: D&D 5e API monsters (engine can't fetch; prefab enemies only), "Exit" option.
- Step 0.5 done: engine has no text (keys + ids, save v2 migrates v1/Python), web `lang/en` + `lang/es`,
  `LocaleProvider` picks the browser language. Names accept any Unicode letter.
- Step 1 done: d20 explore table (surprise 1 / battle 2–13 / nothing 14–18 / treasure 19–20), treasure 3d6+2,
  initiative d20 each (tie → hero), attack d20 (1 miss, 20 crit ×2), dodge d20+DEF ≥ 20 (DEF finally matters),
  flee d20 ≥ 11. Tunables in `engine/src/data/constants.ts`. Wolf got harder (rogue L1 ~37% win, attack-only).
- Step 1.5 done: `useTypewriter` reveals new history lines; screen panel waits for the text; Enter skips and still
  runs a typed command; respects prefers-reduced-motion. Web has vitest for pure UI utils.
- Step 1.6 done: `useOptionCursor` (highlight resets per screen), Enter on empty prompt picks it, typed text
  still wins; `useAutoScroll` only follows while near the bottom; click refocuses the prompt (mouse only).
- Step 1.7 done: `Dice` type (`dice/`), weapons dagger/staff 1d4+1, bow 1d6+1, sword 1d8+1, axe 1d10+2,
  war hammer 2d8+1, unarmed flat 1; potion 4d6+16. Shop compares dice averages. Save v3 (flat numbers migrate
  to current dice). Engine tests use flat bow/potions via `withHero` so older tests stay exact.
- Step 1.8 done: second `useTypewriter` for `view.lines` in `TerminalLayout`; `useScreenSeq` gives panel lines new ids
  per screen/text change so typing restarts (battle status retypes each turn, by choice).
- Step 1.9 done: `TerminalLayout` is `h-dvh` flex; history box `overflow-y-auto` (`useAutoScroll` follows that box),
  panel + prompt `shrink-0`; panel capped at `50dvh` with its own scroll, highlighted option kept in view.
- Steps 2 + 2.5 done: no heal after victory. Phase `camp { turns }`: `makeCamp` → `rest` (d20 watch: ambush on
  ≤ 3 + turns, cap 10 → surprise battle, camp lost; 20 full HP; else heal (level+3)d8) → `breakCamp`. Items usable
  in camp; explore/shop are not. Defeat: full heal but lose half the gold (`DEFEAT_GOLD_LOSS`).
- Step 2.6 done: messages carry thresholds (attack fumble/crit, dodge roll+DEF vs target, flee target, explore
  table, watch ambush/perfect, treasure dice). Web: `lang/<code>/dice.ts` fragments + `lead()`; `SettingsProvider`
  (+ `SettingsManager`, localStorage `terminal-void:settings`) holds `dice` visibility for 9 categories.
- Step 3 done (2026-12-12): map in `engine/src/data/world.ts` (2 areas → 4 scenarios → 12 rooms, exits both ways,
  tested). `explore` action replaced by `move { to }`: walk through an exit, the explore d20 rolls on entering.
  `GameState.room`; headings on entering a new area/scenario; defeat wakes up at `GameState.respawn` (room of the last
  `makeCamp`, else `START_ROOM`); save v4 keeps room + respawn (older saves → start room). Enemies/treasure global at this step. Web: game menu = current room (name, area ·
  scenario, description, "Walk to …" exits first); names/descriptions in `lang/<code>/content.ts`.
- Step 4.0 done (2026-12-22): `AREAS` in `engine/src/data/world.ts` holds each area's enemy pool (Boot Sector: slime, goblin;
  Deep Net: goblin, wolf, orc). Exploring and camp ambushes pick from `enemyPool(room)`. Treasure still global.
- Step 4.0.5 done (2026-12-22): `enemyStats` (+1 ATK, no DEF per level); orc 90 HP / 12 ATK / 3 DEF (was 120/18/6).
  Simulated orc wins (warrior/hunter/rogue, 2 potions): level 1 55/24/12%, level 10 with war hammer 97/63/50% (was ~0).
- Step 4.1 done (2026-12-22): battle phase holds `enemies[]` (fallen ones stay at hp 0 so positions don't move) and
  `attack { target? }`. Group size and members come from the area (`AREAS.groupSizes`: Boot Sector 1–2, Deep Net 1–3);
  each enemy has less HP in a group (`GROUP_HP`: pair 45%, trio 25%). One initiative and one flee roll for the group, every
  enemy standing strikes each round, a surprise gives only one free strike, rewards add up. Repeated types are numbered
  (`Ref.number`). Simulated trio wins in Deep Net (warrior/hunter/rogue): level 1 28/13/10%, level 10 83/54/42%.
- Step 5.1 done (2026-12-22): weapons can have `crit` (lowest d20 that crits) and `defense` (extra DEF). Hunter: bow 1d8+2,
  longbow 2d6+4 (crit 17+), crossbow 2d10+6 (crit 16+). Rogue: dagger +4 DEF, twin daggers 2d4+2 +5, shadow blade 2d6+3 +6.
  `SHOP_WEAPONS` has price + optional `class`; the shop offers what costs more than the equipped weapon. Goblins use
  `rusty_knife` (old dagger). Known weapons load with their current stats (no save bump). Simulated wins, 2 potions
  (warrior/hunter/rogue): level 1 orc 55/53/49%, trio 25/23/19%; level 10 with the best weapon, orc 96/89/85%, trio 84/70/70%.
- Step 5.2 done (2026-12-22): Mage (70 HP, 6 ATK, 40 MP) with `SPELLS`: firebolt (one enemy, 2d8+10, 6 MP), chain lightning
  (all, 2d6+7 each, 12 MP), mend (3d8+12 HP, 8 MP; battle only). Action `cast { spell, target? }`; spells never miss, can't be dodged,
  and grow with level and `Weapon.spellPower` (ember staff +3, void staff +6). Camp recovers MP ((level+3)d6, full on 20), defeat
  refills it. `isCaster` decides who sees MP. The shop also offers a class weapon at the same price as the equipped one.
  Simulated mage wins, full MP, 2 potions, levels 1/5/10: orc 54/73/77%, trio 30/78/94%; orc with no MP 0%.
- Step 5.3 done (2026-12-22): `SKILLS`, limited uses per battle, no MP. Warrior: Second Wind (free heal 1d6+1), Action Surge (second
  strike at 50%). Hunter: Hunter's Mark (free, +1d6 per hit on it), Volley (all enemies, 80% damage). Rogue: Sneak Attack (+3d6, 2 uses,
  needs initiative or hiding), Hide (+12 DEF, next attack crits unless it misses). Battle phase holds `effects { used, hidden, marked }`;
  `skillError` decides what can be used (the UI hides the rest). SRD attribution, word for word: Credits screen + README.
  Simulated wins without → with skills (warrior/hunter/rogue): level 1 orc 56/53/50 → 68/69/65%, trio 26/24/18 → 50/47/38%;
  level 10 orc 96/89/85 → 99/97/94%, trio 85/69/69 → 94/93/79%.
- Step 5.3.5 done (2026-12-22): battle menus (web only): Attack / Skills / Spells → which one (with a dim explanation) → which enemy, each
  with Back; steps with nothing to choose are skipped. `BattleMenu` state lives in `GameProvider` and returns to the root after every
  move. Whole typed commands ("attack goblin 2", "firebolt orc") still work through `ScreenView.shortcuts`.
  The character sheet only names skills/spells; Skills and Spells screens explain them.
- Step 5.4 done (2026-12-22): mage spells are learned by level (`Spell.level`, announced on level up): 1 Firebolt, Magic Missile (3 random darts,
  spares sleepers), Shield (free, +5 DEF this round); 2 Mend; 3 Sleep (d20 ≥ 6, 2 turns, damage wakes); 4 Burning Hands (first two);
  5 Chain Lightning. `spellError` decides what can be cast; `effects` also holds `shielded` and `asleep`. Simulated wins, full MP,
  levels 1/3/5/10: orc 65/73/86/99%, trio 44/65/87/97%.
- Text styles: dice details marked in `lang/format` (`mark`/`lead`, private-use markers) and colored `text-dice`;
  narrative message keys (`lib/narrative.ts`) in italics; mechanics upright.
- Web: `GameProvider` + `useGame`, `SaveManager` (localStorage), one view builder per screen in `views/`,
  Tailwind v4 with tokens in `styles/global.css`, UI strings in `lang/`. Font: Departure Mono (self-hosted woff2 in `public/fonts`, preloaded, `font-display: block`). Options = buttons = typed commands.
