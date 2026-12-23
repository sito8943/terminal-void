import { WORDS } from "../lang";
import { campList, optionValue, partsOf, problemsAt, type Menus, type OptionParts, type Problem } from "../lib";
import { OptionSample } from "./OptionSample";
import { Picker } from "./Picker";
import { ProblemNote } from "./ProblemNote";
import { Tick } from "./Tick";

interface OptionRowProps {
  id: string;
  name: string;
  menus: Menus;
  /** How the options that say nothing show. */
  usual: string;
  problems: readonly Problem[];
  onOption: (id: string, value: unknown, label: string) => void;
  onCamp: (list: string[] | null, label: string) => void;
}

const SHOWS = Object.entries(WORDS.menus.shows);

/** An option of the menus, with how it shows and where. */
export function OptionRow({ id, name, menus, usual, problems, onOption, onCamp }: OptionRowProps) {
  const words = WORDS.menus;
  const parts = partsOf(menus.options?.[id]);
  const show = parts.show ?? usual;
  const keepsText = menus.keepText.includes(id);
  const camp = menus.campOnly ?? [];
  const usualName = SHOWS.find(([way]) => way === usual)?.[1] ?? usual;
  const set = (more: OptionParts) => onOption(id, optionValue({ ...parts, ...more }), name);

  return (
    <div className="option">
      <OptionSample name={name} show={show} icon={parts.icon ?? menus.icons[id] ?? []} />
      <strong>{name}</strong>
      <Picker
        aria-label={words.howShows(name)}
        data-key={`show-${id}`}
        value={parts.show ?? ""}
        choices={[["", words.likeRest(usualName)], ...SHOWS.filter(([way]) => way !== "icon" || !keepsText || parts.show === "icon")]}
        onPick={(way) => set({ show: way || undefined })}
      />
      <Tick label={words.wide} data-key={`wide-${id}`} checked={parts.wide === true} disabled={show === "icon"} onTick={(wide) => set({ wide })} />
      {menus.campOptions.includes(id) && (
        <Tick label={words.camp} data-key={`camp-${id}`} checked={camp.includes(id)} onTick={(on) => onCamp(campList(camp, id, on, menus.campOptions), words.campOf(name))} />
      )}
      {keepsText && <p className="hint option__note">{words.keepsText}</p>}
      {problemsAt(problems, `options.${id}`).map((problem) => (
        <div key={problem.where + problem.message} className="option__note">
          <ProblemNote problem={problem} />
        </div>
      ))}
    </div>
  );
}
