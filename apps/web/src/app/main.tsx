import { mountGame } from "./mount";
import { startAppUpdates } from "@/features/update";

mountGame(document.getElementById("root")!);

startAppUpdates();
