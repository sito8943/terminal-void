import { Card, FieldGroup } from "@/shared/components";
import { WORDS } from "@/lang";
import { ANY, gendersWithNames, nameIn, racesWithNames, type ViewProps } from "@/shared/lib";
import { NameList } from "./components/NameList";

/** The dictionary that names made-up characters, in data/names.json: by race, then by gender. */
export function NamesView({ project }: ViewProps) {
  const words = WORDS.names;
  const { data, texts, lang } = project.editing;
  const label = (table: "races" | "genders", id: string) => (id === ANY ? words.any[table] : nameIn(texts, lang, table, id));
  return (
    <div className="names">
      <h2>{WORDS.views.names}</h2>
      {racesWithNames(data).map((race) => (
        <Card key={race} title={label("races", race)}>
          <div className="names__lists">
            {gendersWithNames(data, race).map((gender) => (
              <FieldGroup key={gender} label={label("genders", gender)} info={gender === ANY ? words.info.any : words.info.gender(label("genders", gender))}>
                <NameList project={project} race={race} gender={gender} />
              </FieldGroup>
            ))}
          </div>
        </Card>
      ))}
    </div>
  );
}
