import { mountStudio } from "./mount";
import { httpBackend } from "@/shared/lib";

const root = document.getElementById("root");
if (!root) throw new Error("index.html has no #root");
mountStudio(root, httpBackend);
