import type { ContentTexts } from "../types";

export const content: ContentTexts = {
  enemies: { slime: "Slime", goblin: "Goblin", wolf: "Wolf", orc: "Orc", skeleton: "Skeleton", ghoul: "Ghoul", ogre: "Ogre", troll: "Troll" },
  weapons: {
    unarmed: "Unarmed",
    dagger: "Dagger",
    sword: "Sword",
    bow: "Bow",
    staff: "Staff",
    axe: "Axe",
    war_hammer: "War Hammer",
    rusty_knife: "Rusty Knife",
    claws: "Claws",
    greatclub: "Greatclub",
    longbow: "Longbow",
    crossbow: "Crossbow",
    twin_daggers: "Twin Daggers",
    shadow_blade: "Shadow Blade",
    ember_staff: "Ember Staff",
    void_staff: "Void Staff",
  },
  spells: {
    firebolt: { name: "Firebolt", description: (dice) => `${dice} damage to one enemy; never misses. Fire: stops regeneration for a turn` },
    magic_missile: { name: "Magic Missile", description: (dice) => `3 darts of ${dice} damage at random enemies; never misses` },
    shield: { name: "Shield", description: () => "+5 DEF this round; keeps your turn" },
    mend: { name: "Mend", description: (dice) => `heals ${dice} HP` },
    sleep: { name: "Sleep", description: () => "may put an enemy to sleep for 2 turns; damage wakes it" },
    burning_hands: { name: "Burning Hands", description: (dice) => `${dice} damage to the first two enemies; never misses. Fire: stops regeneration for a turn` },
    chain_lightning: { name: "Chain Lightning", description: (dice) => `${dice} damage to every enemy; never misses` },
  },
  skills: {
    second_wind: { name: "Second Wind", description: "recover some HP without losing your turn" },
    action_surge: { name: "Action Surge", description: "attack, then strike again at half damage" },
    hunters_mark: { name: "Hunter's Mark", description: "mark an enemy: your hits on it deal extra damage; keeps your turn" },
    volley: { name: "Volley", description: "shoot every enemy at 80% damage" },
    sneak_attack: { name: "Sneak Attack", description: "extra damage; needs you to act first or be hidden" },
    hide: { name: "Hide", description: "much harder to hit, and your next attack crits unless it misses" },
  },
  items: { potion: { name: "Potion", description: "Restores 4d6+16 HP." } },
  classes: { warrior: "Warrior", hunter: "Hunter", rogue: "Rogue", mage: "Mage" },
  areas: { boot_sector: "Boot Sector", deep_net: "Deep Net", kernel_abyss: "Kernel Abyss" },
  scenarios: {
    cold_start: "Cold Start",
    memory_banks: "Memory Banks",
    dead_links: "Dead Links",
    null_cathedral: "Null Cathedral",
    ring_zero: "Ring Zero",
    panic_pits: "Panic Pits",
  },
  rooms: {
    edge_of_void: {
      name: "Edge of the Void",
      description: "A cursor blinks over nothing. This is where every hero wakes up.",
    },
    prompt_plaza: {
      name: "Prompt Plaza",
      description: "An empty square of green glyphs, waiting for a command that never comes.",
    },
    bios_hall: { name: "BIOS Hall", description: "Ancient settings carved in stone. Nobody remembers the password." },
    stack_ruins: { name: "Stack Ruins", description: "Frames piled on frames. The top one creaks when you step on it." },
    heap_wastes: { name: "Heap Wastes", description: "Lost allocations drift like dunes. Nothing here was ever freed." },
    cache_shrine: {
      name: "Cache Shrine",
      description: "Warm light. Everything feels familiar, as if you had been here before.",
    },
    broken_bridge: {
      name: "Broken Bridge",
      description: "A sign hangs from the rails: 404. The other side is still there. Mostly.",
    },
    link_rot_marsh: { name: "Link-Rot Marsh", description: "Dead hyperlinks rot in the water, still underlined." },
    echo_server: { name: "Echo Server", description: "Whatever you say comes back. Sometimes before you say it." },
    null_nave: { name: "Null Nave", description: "Pews of nothing face an altar of nothing. The silence has weight." },
    daemon_crypt: {
      name: "Daemon Crypt",
      description: "Old processes sleep here. Some of them still listen on their ports.",
    },
    root_altar: {
      name: "Root Altar",
      description: "A single prompt glows in the dark: #. Whoever stands here can do anything.",
    },
    syscall_gate: {
      name: "Syscall Gate",
      description: "The altar opens onto a black stair. Below, nothing asks for permission. Weak heroes should turn back.",
    },
    interrupt_hall: {
      name: "Interrupt Hall",
      description: "Bells ring without pattern. Each one means something, somewhere, had to stop.",
    },
    scheduler_wheel: {
      name: "Scheduler Wheel",
      description: "A huge wheel grants everyone a slice of time. Yours is getting shorter.",
    },
    zombie_pens: {
      name: "Zombie Pens",
      description: "Finished processes wait behind bars for a parent that never comes.",
    },
    core_dump: {
      name: "Core Dump",
      description: "Everything that ever crashed was thrown here. The pile is still warm.",
    },
    panic_throne: {
      name: "Panic Throne",
      description: "An empty throne, and one line carved above it: not syncing.",
    },
  },
};
