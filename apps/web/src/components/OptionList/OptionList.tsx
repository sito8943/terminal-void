import type { OptionListProps } from "./types";

export function OptionList({ options, onChoose }: OptionListProps) {
  return (
    <ol className="mt-2 list-none p-0">
      {options.map((option, i) => (
        <li key={i}>
          <button
            type="button"
            onClick={() => onChoose(option)}
            className="block w-full cursor-pointer overflow-x-auto whitespace-pre py-1 text-left font-mono text-fg hover:text-accent focus-visible:text-accent focus-visible:outline-none"
          >
            [{i + 1}] {option.label}
          </button>
        </li>
      ))}
    </ol>
  );
}
