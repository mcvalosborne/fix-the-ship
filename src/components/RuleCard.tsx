import type { Rule, SimulationDef } from "../engine/simulator.ts";

interface Props {
  rule: Rule;
  sim: SimulationDef;
  title: string;
  onClick?: () => void;
  looked?: boolean;
  glow?: boolean;
}

/** ENGINE-1's current rule, as a card. A button when the child can inspect it. */
export function RuleCard({ rule, sim, title, onClick, looked, glow }: Props) {
  const action =
    sim.actions.find((a) => a.id === rule.action)?.label ?? rule.action;
  const condition = rule.condition
    ? sim.conditions.find((c) => c.id === rule.condition)?.label
    : null;

  const body = (
    <>
      <span className="card-title">{title}</span>
      <code className="rule">
        <b>REPEAT</b>: {action}
        {condition && (
          <>
            {" "}
            <b>UNTIL</b> {condition}
          </>
        )}
      </code>
      {onClick && (
        <span className="look-tag">{looked ? "✓ Looked" : "Tap to look"}</span>
      )}
    </>
  );

  return onClick ? (
    <button
      type="button"
      className={`rule-card ${looked ? "looked" : ""} ${glow ? "glow" : ""}`}
      onClick={onClick}
    >
      {body}
    </button>
  ) : (
    <div className="rule-card">{body}</div>
  );
}
