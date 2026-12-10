import { useEffect, useRef, type ReactNode } from "react";

const BEATS = [
  { beat: "symptom", label: "Alarm" },
  { beat: "inspect", label: "Look closer" },
  { beat: "diagnose", label: "Why?" },
  { beat: "fix", label: "Fix it" },
] as const;

interface Props {
  beat: string;
  heading: string;
  children: ReactNode;
}

/** Shared layout: beat strip, a heading that takes focus on arrival, then the scene. */
export function SceneFrame({ beat, heading, children }: Props) {
  const h = useRef<HTMLHeadingElement>(null);
  useEffect(() => h.current?.focus(), [heading]);

  return (
    <section className={`scene scene-${beat}`}>
      <ol className="beats" aria-label="Steps">
        {BEATS.map((b, i) => (
          <li key={b.beat} aria-current={b.beat === beat ? "step" : undefined}>
            <span className="beat-num">{i + 1}</span> {b.label}
          </li>
        ))}
      </ol>
      <h2 ref={h} tabIndex={-1}>
        {heading}
      </h2>
      {children}
    </section>
  );
}

export function ContinueButton({
  label = "Next",
  onClick,
  disabled,
  hint,
}: {
  label?: string;
  onClick: () => void;
  disabled?: boolean;
  hint?: string;
}) {
  return (
    <div className="continue">
      {disabled && hint && <p className="hint">{hint}</p>}
      <button
        type="button"
        className="primary"
        onClick={onClick}
        disabled={disabled}
      >
        {label} <span aria-hidden="true">→</span>
      </button>
    </div>
  );
}
