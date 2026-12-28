import type { Screen } from "@/shared/lib/screens";

export interface BackgroundProps {
  screen: Screen;
  /** Where the hero is, once there is a game going. */
  place?: { area: string; scenario: string };
  /** In a battle or an encounter: only the place's picture, whatever the screen. */
  fighting: boolean;
}
