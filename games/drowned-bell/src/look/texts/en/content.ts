import type { Content } from "../../types";

export const content: Content = {
  enemies: { reef_crab: "Reef Crab", needle_fish: "Needlefish", drowned_sailor: "Drowned Sailor", kelp_strangler: "Kelp Strangler", sexton: "Sunken Sexton" },
  weapons: {
    gaff_harpoon: "Gaff Harpoon",
    barbed_harpoon: "Barbed Harpoon",
    whaling_iron: "Whaling Iron",
    tin_lantern: "Tin Lantern",
    brass_lantern: "Brass Lantern",
    storm_lantern: "Storm Lantern",
    leviathan_tooth: "Leviathan Tooth",
    first_flame: "First Flame",
  },
  spells: {
    wick_flame: { name: "Wick Flame", description: (dice) => `attack: ${dice} damage. Fire: stops regeneration for a turn` },
    lantern_ward: { name: "Lantern Ward", description: () => "reaction: +4 armor until your next turn, by itself when it stops a hit" },
    tide_lullaby: { name: "Tide Lullaby", description: () => "an enemy that fails its save sleeps; damage wakes it up" },
    beacon_burst: { name: "Beacon Burst", description: (dice) => `${dice} damage to every enemy, half if they save. Fire: stops regeneration for a turn` },
  },
  skills: {
    deep_breath: { name: "Deep Breath", description: "bonus action: recover 1d6 + your level HP, and advantage on your next attack this turn" },
    barbed_point: { name: "Barbed Point", description: "by itself: critical hits on 19 and 20, and once per turn +1d4 damage to an enemy already hurt" },
    twin_thrust: { name: "Twin Thrust", description: "by itself: two attacks with each attack action" },
  },
  items: {
    salt_tonic: { name: "Salt Tonic", description: "Restores 1d8+4 HP." },
    ember_rum: { name: "Ember Rum", description: "Restores 1d6+2 HP and 1d6+3 MP." },
  },
  titles: { bell_silencer: "Silencer of the Bell" },
  classes: { diver: "Diver", lampkeeper: "Lampkeeper" },
  areas: { flooded_village: "Flooded Village", bell_trench: "Bell Trench" },
  scenarios: { low_street: "Low Street", sunken_stair: "Sunken Stair" },
  features: {
    wreck: {
      name: "Wreck",
      here: "A fishing boat lies on its side, its hold nailed shut.",
      option: "Pry open the hold",
      detail: ({ percent, hp }) => `${percent}% chance. Coins or a bottle; each slip costs up to ${hp} HP`,
      success: "The planks come away in a cloud of silt!",
      fail: (damage) => `Your hand slips on the barnacles: ${damage} damage.`,
      loot: { gold: (gold, total) => `You scoop up ${gold} gold from the hold. Total: ${total}`, item: (item) => `A sealed bottle floats out: ${item}!` },
    },
    vigil_lamp: {
      name: "Vigil lamp",
      here: "A vigil lamp stands on the altar, dark and full of oil.",
      option: "Relight the vigil lamp",
      detail: ({ percent, mana }) => `${percent}% chance, one try. Gives ${mana ? "MP" : "XP"}`,
      success: "The wick catches, even down here.",
      fail: () => "The wick hisses and stays dark.",
      mana: { gained: (mp) => `Its warmth settles in you: +${mp} MP.`, full: "Your MP is already full. The lamp can wait." },
      xp: { gained: (xp) => `The light shows old carvings of the trench: +${xp} XP.` },
    },
  },
  rooms: {
    old_quay: { name: "Old Quay", description: "The last dry stones. Below the edge, the village roofs sway under green water." },
    eel_street: { name: "Eel Street", description: "Doors hang open on both sides. Something long turns a corner ahead of you." },
    wreck_yard: { name: "Wreck Yard", description: "Boats lie where the tide left them, ribs to the sky that is now water." },
    salt_chapel: { name: "Salt Chapel", description: "White crust covers the pews. Behind the altar, steps go down into the dark." },
    trench_stair: { name: "Trench Stair", description: "Stone steps without end. Every stroke of the bell shakes your teeth." },
    bell_floor: { name: "Bell Floor", description: "A great bell rests in the sand. Its rope still moves." },
  },
  summons: { sexton: ({ enemy, enemies }) => `${enemy} rings for the drowned: ${enemies}!` },
};
