import { useContext } from "react";
import { StudioContext, type Studio } from "@/shared/providers/StudioContext";

export function useStudio(): Studio {
  const studio = useContext(StudioContext);
  if (!studio) throw new Error("useStudio needs a StudioProvider");
  return studio;
}
