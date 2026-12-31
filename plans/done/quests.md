# Quests

Status: done.

## Goal

NPCs give quests. A quest has objectives (defeat an enemy, go to a room, talk to an NPC). Some are handed in to the NPC
that gave them (`deliver`), others end the moment the last objective is met. Quests can be unrelated or a chain (one
opens after others are completed). When an NPC has no quest left to give or to take back, it says its generic lines.

## Data: `data/quests.json`

```jsonc
{
  "sign_up": {
    "objectives": [
      { "go": "training_grounds" },
      { "talk": "secretary" },
      { "defeat": "giant_rat", "count": 3 }   // count: default 1, kills after the quest was accepted
    ],
    "inOrder": true,      // default false: any order. true: only the first objective not met yet can progress
    "deliver": true,      // default false: completes when the last objective is met. true: talk to its giver to complete
    "after": ["other"],   // quests to complete before this one is offered (default: none)
    "rewards": [ ... ]    // FeatureReward[], same as npcs.gives (loot, mana, xp, only casters/others); default none
  }
}
```

- `NpcData.quests?: readonly string[]`: the quests it gives, in order of preference. A quest has one giver at most
  (the checker says so); a quest no NPC gives is a warning.
- `GameData.quests?: Readonly<Record<string, QuestData>>`, loaded from `data/quests.json` (optional file).

## State (per hero, in `GameState`; all optional, old saves stay valid)

- `quests?: Readonly<Record<string, QuestProgress>>`: accepted, not completed. `QuestProgress = { met: readonly boolean[]; kills: readonly number[] }`
  (one entry per objective; `kills[i]` counts only for defeat objectives). All met + `deliver` = ready to hand in.
- `questsDone?: readonly string[]`: completed quests.
- `declined?: readonly string[]`: quests the hero said "not now" to; they are offered after the others.
- `offer?: { npc: string; quest: string }`: the quest the NPC just offered. Any action but accept/decline clears it.

## Actions

- `talk` (existing), in this order: 1) meets the current `talk` objectives that point to this NPC (`quest.talk` with the
  quest's line, `quest.objective`); 2) hands in every ready `deliver` quest of this NPC (rewards, `quest.done`);
  3) if one of its quests is available (not active, not done, every `after` done), offers the first one, not-declined first
  (`quest.offer`, sets `offer`); 4) if 1–3 said nothing: with an active quest of its own, reminds it (`quest.reminder`);
  else its usual line: `npc.talk` (lines) — or `npc.after` once every quest it gives is done (texts `after`, falls back to `lines`).
  With `inOrder`, a `go` to the room the hero already stands in is met as soon as it opens.
  `gives` stays as today (first talk).
- `{ type: "acceptQuest" }`: takes the offer (`quest.start`); objectives already met at once are checked (a `go` to the room
  the hero stands in). Removes it from `declined`.
- `{ type: "declineQuest" }`: drops the offer, adds the quest to `declined` (`quest.declined`).
- Hooks: `move` meets `go` objectives; a battle won (each enemy defeated, by id) counts `defeat` objectives.
  When every objective is met: no `deliver` → completed at once (rewards, `quest.done`); `deliver` → `quest.ready`.
  `inOrder`: only the first objective not met can progress.

## Messages (keys + ids, no text)

`quest.offer {npc, quest}`, `quest.start {quest}`, `quest.declined {quest}`, `quest.objective {quest, index}`,
`quest.ready {quest, npc}`, `quest.done {quest}`, `quest.reminder {npc, quest}`, `quest.talk {npc, quest}`, `npc.after {npc, roll}`.
New `RefKind` `"quest"`.

## Texts (`content.quests.<id>`)

`{ name, description?, offer: string[], reminder?, done?, talk?: { <npcId>: line }, objectives?: string[] }`.
`offer`: the lines the NPC says, in order, leading up to the quest; Accept / Not now come after the last one.
Objective labels are made by the web from data when `objectives[i]` is missing ("Defeat 3 Giant Rats", "Go to Training Grounds",
"Talk to Paul"). NPC texts get `after?: string[]`.

## Steps

1. Engine + loader + save + checker (+ tests, `games/GUIDE.md`, schema/EFFECTS if they list data files). Done.
2. Done. Web: Accept / Not now in the room menu while `offer` is set; a Quests screen (journal: active with objectives ticked, done);
   messages en + es.
3. Done. Studio: Quests in Things (objectives editor, inOrder/deliver switches, after, rewards, texts), NPC form picks its quests and `after` lines.
4. Done. Beyond the World: Paul gives `sign_up` (go to the Training Yard, talk to the new Secretary).
