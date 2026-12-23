// The engine's shapes with The Drowned Bell's own ids, so a typo in the map doesn't compile.

import type { AreaData, GroupData, RoomData, ScenarioData } from "@terminal-void/engine";
import type { EnemyKey, FeatureKey } from "./constants";
import type { AreaKey, RoomKey, ScenarioKey } from "./world";

export interface Area extends AreaData {
  groups: readonly (GroupData & { enemies: readonly EnemyKey[] })[];
}

export interface Scenario extends ScenarioData {
  area: AreaKey;
}

export interface Room extends RoomData {
  scenario: ScenarioKey;
  exits: readonly RoomKey[];
  boss?: EnemyKey;
  feature?: FeatureKey;
}
