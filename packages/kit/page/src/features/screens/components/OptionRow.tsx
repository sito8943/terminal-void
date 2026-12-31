import type { ReactNode } from "react";
import { WORDS } from "@/lang";
import { campList, optionValue, partsOf, problemsAt, sizeIn, sizesBeside, usualSize, type Menus, type OptionParts, type Problem } from "@/shared/lib";
import { SelectField, Switch } from "@/shared/components/core";
import { IconUpload } from "./IconUpload";
import { OptionSample } from "./OptionSample";
import { ProblemNote } from "@/shared/components/ProblemNote";

interface OptionRowProps {
  id: string;
  name: string;
  menus: Menus;
  /** How the options that say nothing show. */
  usual: string;
  problems: readonly Problem[];
  onOption: (id: string, value: unknown, label: string) => void;
  onCamp: (list: string[] | null, label: string) => void;
  onHidden: (list: string[] | null, label: string) => void;
  /** Where its words are written, in place of its name: the field of its label, when the screen has one. */
  text?: ReactNode;
  /** What its button says now, for the sample. */
  says?: string;
  /** The address of the game's own picture of its icon. */
  picture?: string;
}

const SHOWS = Object.entries(WORDS.menus.shows).map(([value, label]) => ({ value, label }));

const sizeName = (px: number) => WORDS.menus.sizeOption(px, WORDS.menus.sizeNames[px]);

/** An option of the menus as a card: how it looks on top, its words, how it shows, and where. */
export function OptionRow({ id, name, menus, usual, problems, onOption, onCamp, onHidden, text, says, picture }: OptionRowProps) {
  const words = WORDS.menus;
  const parts = partsOf(menus.options?.[id]);
  const show = parts.show ?? usual;
  const keepsText = menus.keepText.includes(id);
  const camp = menus.campOnly ?? [];
  const hidden = menus.hiddenOptions ?? [];
  const usualName = SHOWS.find(({ value }) => value === usual)?.label ?? usual;
  const ownSize = sizeIn(parts.size);
  const gameSize = sizeIn(menus.options?.size);
  const sizes = sizesBeside(usualSize, ownSize, gameSize !== undefined);
  const set = (more: OptionParts) => onOption(id, optionValue({ ...parts, ...more }), name);

  return (
    <article className="option" aria-label={name}>
      <div className="option__look">
        <OptionSample name={says || name} show={show} icon={parts.icon ?? menus.icons[id] ?? []} picture={picture} size={ownSize ?? gameSize ?? usualSize} />
        <IconUpload id={id} name={name} hasPicture={picture !== undefined} />
      </div>
      {text ? <div className="option__text">{text}</div> : <strong className="option__name">{name}</strong>}
      <div className="option__show">
        <SelectField
          label={words.showsAs}
          aria-label={words.howShows(name)}
          data-key={`show-${id}`}
          value={parts.show ?? ""}
          options={[{ value: "", label: words.likeRest(usualName) }, ...SHOWS.filter(({ value }) => value !== "icon" || !keepsText || parts.show === "icon")]}
          onChange={(way) => set({ show: way || undefined })}
        />
        {show !== "text" && (
          <SelectField
            label={words.iconSize}
            info={words.iconSizeHint}
            aria-label={words.iconSizeOf(name)}
            data-key={`size-${id}`}
            value={ownSize === undefined ? "" : String(ownSize)}
            options={[{ value: "", label: gameSize === undefined ? sizeName(usualSize) : words.likeRest(sizeName(gameSize)) }, ...sizes.map((px) => ({ value: String(px), label: sizeName(px) }))]}
            onChange={(px) => set({ size: px ? Number(px) : undefined })}
          />
        )}
      </div>
      <div className="option__switches">
        <Switch label={words.wide} data-key={`wide-${id}`} isOn={parts.wide === true} disabled={show === "icon"} onChange={(wide) => set({ wide })} />
        {menus.campOptions.includes(id) && (
          <Switch label={words.camp} data-key={`camp-${id}`} isOn={camp.includes(id)} onChange={(on) => onCamp(campList(camp, id, on, menus.campOptions), words.campOf(name))} />
        )}
        {menus.hideableOptions.includes(id) && (
          <Switch label={words.hidden} data-key={`hidden-${id}`} isOn={hidden.includes(id)} onChange={(on) => onHidden(campList(hidden, id, on, menus.hideableOptions), words.hiddenOf(name))} />
        )}
      </div>
      {keepsText && <p className="hint option__note">{words.keepsText}</p>}
      {problemsAt(problems, `options.${id}`).map((problem) => (
        <div key={problem.where + problem.message} className="option__note">
          <ProblemNote problem={problem} />
        </div>
      ))}
    </article>
  );
}
