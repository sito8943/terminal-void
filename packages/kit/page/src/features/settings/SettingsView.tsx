import { Switch } from "@/shared/components/core";
import { useStudio } from "@/shared/hooks";
import { WORDS } from "@/lang";

/** How the studio itself works, not the game: kept in this browser or app. */
export function SettingsView() {
  const { autoSave, setAutoSave } = useStudio();
  const words = WORDS.settings;
  return (
    <section className="studio-settings">
      <h2>{words.saving}</h2>
      <Switch label={WORDS.autoSave.label} isOn={autoSave} onChange={setAutoSave} />
      <p className="hint">{WORDS.autoSave.hint}</p>
    </section>
  );
}
