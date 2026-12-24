import { mountNewGame, mountStudio } from "./mount";
import { createOverHttp, newGameOverHttp } from "@/features/newGame";
import { httpBackend } from "@/shared/lib";

const element = document.getElementById("root");
if (!element) throw new Error("index.html has no #root");
const root = element;

// On an empty folder, the studio first makes a game there.
void newGameOverHttp().then((empty) => {
  if (empty) mountNewGame(root, { folder: empty.name, onCreate: createOverHttp });
  else mountStudio(root, httpBackend);
});
