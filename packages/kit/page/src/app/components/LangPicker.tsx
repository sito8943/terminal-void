import { useStudio } from "@/shared/hooks";
import { langName, WORDS } from "@/lang";
import { missingIn } from "@/shared/lib";
import { SelectField } from "@/shared/components/core";

/** The language every form writes in. With only one there is nothing to pick. */
export function LangPicker() {
  const { project, pickLang } = useStudio();
  if (!project || project.editing.lang === null || project.editing.langs.length < 2) return null;
  const { lang, langs } = project.editing;
  const options = langs.map((value) => ({ value, label: WORDS.langs.missing(langName(value), missingIn(project, value)) }));
  return (
    <div className="sidebar__lang">
      <SelectField label={WORDS.langs.pick} data-key="lang" value={lang} options={options} onChange={pickLang} />
    </div>
  );
}
