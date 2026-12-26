// The SRD's records as 5e-database (src/2024/en) has them: only the fields the pack reads.

export interface Ref {
  index: string;
  name?: string;
}

export interface AbilityScore {
  index: string;
  name: string;
  full_name: string;
  description?: string | string[];
}

export interface DamageType {
  index: string;
  name: string;
  description?: string | string[];
}

export interface Condition {
  index: string;
  name: string;
  description?: string | string[];
}

export interface Equipment {
  index: string;
  name: string;
  equipment_categories?: Ref[];
  damage?: { damage_dice: string; damage_type: Ref };
  properties?: Ref[];
}

export interface Damage {
  damage_dice: string;
  damage_type?: Ref;
}

export interface Action {
  name: string;
  desc: string;
  attack_bonus?: number;
  damage?: Damage[];
  dc?: { dc_type: Ref; dc_value: number; success_type: string };
  multiattack_type?: string;
  actions?: { action_name: string; count: number | string; type: string }[];
}

export interface Monster {
  index: string;
  name: string;
  size?: string;
  type: string;
  image?: string;
  armor_class: { value: number }[];
  hit_points: number;
  strength: number;
  dexterity: number;
  constitution: number;
  intelligence: number;
  wisdom: number;
  charisma: number;
  damage_resistances: string[];
  damage_vulnerabilities: string[];
  damage_immunities: string[];
  condition_immunities: Ref[];
  challenge_rating: number;
  xp: number;
  proficiency_bonus: number;
  proficiencies?: { value: number; proficiency: Ref }[];
  special_abilities?: { name: string; desc: string }[];
  actions?: Action[];
  bonus_actions?: { name: string; desc: string }[];
  reactions?: { name: string; desc: string }[];
  legendary_actions?: { name: string; desc: string }[];
}

export interface Spell {
  index: string;
  name: string;
  level: number;
  classes: Ref[];
  casting_time: string;
  duration: string;
  concentration: boolean;
  attack_type?: string;
  damage?: { damage_type?: Ref; damage_at_slot_level?: Record<string, string>; damage_at_character_level?: Record<string, string> };
  description: string;
  higher_level?: string;
}
