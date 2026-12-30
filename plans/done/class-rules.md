# Class rules without workarounds

Status: done

A review of Beyond the World's classes found skills and spells that stood in for a rule the engine didn't have. Each one gets its
engine piece, general and never tied to a class, and then the game's data says the rule as it is (SRD 5.2.1). Numbers that are a
balance decision (Rage at 25%, Frenzy at 1d6, Second Wind once) stay.

## What stood in for what

| In the game | The rule | The piece |
|---|---|---|
| Hex and Hunter's Mark as skills | Spells: bonus action, MP, concentration, moved for free when the target falls | spell `marks`, `concentration`, `repeats` |
| Divine Smite as an attack of its own | After a melee hit: no roll, twice the dice on a critical | spell `afterHit` |
| Divine Smite, the same on everyone | 1d8 more on fiends and undead | `against` in a part of `extraDamage` |
| Divine Spark, only healing | It can hurt an enemy instead | skill block `damage` |
| Eldritch Blast "1d10+3", more dice | More beams; Agonizing Blast adds CHA to each | `cantrip: "hits"`, skill block `spellBonus` |
| Healing Word "2d4+3", Divine Spark "1d8+3" | The caster's modifier | spell `addsStat`, `stat` of `heal` |
| Spirit Guardians and Moonbeam hurt once | They stay: a save at the end of each enemy's turn | spell `lingers`, `concentration` |
| Call Lightning and Vampiric Touch (5d6) once | Again each turn for free | spell `repeats`, `concentration` |
| Guiding Bolt without its light | The next attack against the target has advantage | `condition` on a spell that rolls to attack, end `attacked` |
| Sacred Flame, half on a save | Nothing on a save | spell `onSave: "none"` |
| Bardic Inspiration as an aim | A die for a d20 that failed | skill block `inspire` |
| Cutting Words with its own uses | It spends Bardic Inspirations | skill `sharesUses` |
| Uses typed as a number | As many as a modifier or the level | `uses: { stat }`, `uses: { perLevel }`, `spends` |
| Lay on Hands "1d4 + 4 per level" | A pool of 5 HP per level | `heal` with `points` |
| Preserve Life "1d6 + 4 per level" | 5 per level, up to half the HP; a Channel Divinity | `heal` without dice, `upTo`, `sharesUses` |
| Wild Shape as +2 damage and 25% less | A beast's armor and attack, temporary HP, no spells | skill block `shapeshift`, temporary HP |
| Dark One's Blessing heals 3 + level | Temporary HP: CHA + level | `healOnKill` with `stat`, `temporary` |
| Martial Arts repeats the weapon | Unarmed strikes with a die of their own | `moreAttacks` with `damage`, `byLevel` |
| Deflect Attacks as half a hit | 1d10 + DEX + level less; with nothing left, it goes back for a Focus Point | skill block `reduceHit`, its `sendsBack` |
| Armor 11 (monk) and 13 (sorcerer) | 10 + DEX + WIS; 10 + DEX + CHA | skill block `unarmored` |
| Sacred Weapon as +2 damage | CHA to the attack rolls | condition `attackStat` |
| Innate Sorcery as an aim | Advantage on spell attacks and +1 DC | conditions `spellAttacks`, `spellDc` |
| Quickened Fire Bolt, a copied spell | Any spell as a bonus action, for 2 sorcery points | skill block `quicken` |

## Steps

1. Engine, with tests.
2. Web: menus, the hero's line, texts in en and es.
3. Loader, checker, studio, `games/README.md`.
4. Beyond the World's data; simulate every class again.

## Left out

- Shield against Magic Missile, Dissonant Whispers' forced move, Sleep's second save, Mind Spike's concentration.
- Favored Enemy's free casts (uses are per battle, so they would always be free) and one spell with a slot per turn (only with
  Quickened Spell).
- Bardic Inspiration goes to its own bard: there is no party.
- `packages/srd` still imports lasting spells in the old form.
