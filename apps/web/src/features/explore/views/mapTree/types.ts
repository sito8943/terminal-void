export interface MapRoom {
  id: string;
  /** False: only seen from the room next to it. */
  visited: boolean;
  /** Exits to rooms of the map that the tree doesn't join to this one (a loop). */
  others: string[];
}

export interface MapTree {
  room: MapRoom;
  branches: MapTree[];
}
