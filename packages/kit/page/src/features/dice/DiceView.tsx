import { Card } from "@/shared/components";
import { useChange } from "@/shared/hooks";
import { WORDS } from "@/lang";
import { dataEdit, problemsAt, valueAt, type ViewProps } from "@/shared/lib";
import { DiceField } from "@/features/things";
import { AdvantageRule } from "./components/AdvantageRule";
import { AdvantageTexts } from "./components/AdvantageTexts";
import { ConcentrationRule } from "./components/ConcentrationRule";
import { ExploreTable } from "./components/ExploreTable";
import { RuleNumber } from "./components/RuleNumber";
import { SurprisedRule } from "./components/SurprisedRule";
import { ATTACK_RULES, REST_RULES, TARGET_RULES } from "./constants";

/** The dice every game rolls by its rules, in data/rules.json: exploring, attacks, fleeing, saves and rests. */
export function DiceView({ project }: ViewProps) {
  const change = useChange();
  const words = WORDS.diceRules;
  const { data } = project.editing;
  const treasure = valueAt(data.rules, ["treasureDice"]);
  const groups = [
    [words.groups.attacks, ATTACK_RULES],
    [words.groups.targets, TARGET_RULES],
    [words.groups.rest, REST_RULES],
  ] as const;
  return (
    <div className="dice-rules">
      <h2>{WORDS.views.dice}</h2>
      <Card title={words.groups.explore}>
        <ExploreTable project={project} />
        <div className="dice-rules__fields">
          <DiceField
            label={words.treasure}
            data-key="treasureDice"
            value={typeof treasure === "string" ? treasure : ""}
            isRequired
            error={problemsAt(project.problems, "rules.treasureDice")[0]?.message}
            onCommit={(next) => change([dataEdit(data, "rules", ["treasureDice"], next)], words.treasure)}
          />
        </div>
      </Card>
      {groups.map(([title, rules]) => (
        <Card key={title} title={title}>
          <div className="dice-rules__fields">
            {rules.map((rule) => (
              <RuleNumber key={rule.id} rule={rule} project={project} />
            ))}
          </div>
        </Card>
      ))}
      <Card title={words.groups.advantage}>
        <AdvantageRule project={project} />
        <AdvantageTexts project={project} />
      </Card>
      <Card title={words.groups.concentration}>
        <ConcentrationRule project={project} />
      </Card>
      <Card title={words.groups.surprised}>
        <SurprisedRule project={project} />
      </Card>
    </div>
  );
}
