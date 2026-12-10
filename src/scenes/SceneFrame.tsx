import { useEffect, useRef, type ReactNode } from "react";
import { ReadAloudToggle } from "../components/ReadAloudToggle.tsx";

const BEATS = [
  { beat: "symptom", label: "Alarm" },
  { beat: "inspect", label: "Look closer" },
  { beat: "diagnose", label: "Why?" },
  { beat: "fix", label: "Fix it" },
] as const;

interface Props {
  beat: string;
  heading: string;
  /** The picture: left column on wide screens, top on narrow ones. */
  art?: ReactNode;
  /** Words and controls: right column. */
  children: ReactNode;
}

/** Shared layout: beat strip, a heading that takes focus on arrival, then picture + words. */
export function SceneFrame({ beat, heading, art, children }: Props) {
  const h = useRef<HTMLHeadingElement>(null);
  useEffect(() => h.current?.focus(), [heading]);

  return (
    <section className={`scene scene-${beat}`}>
      <header className="scene-head">
        <ol className="beats" aria-label="Steps">
          {BEATS.map((b, i) => (
            <li
              key={b.beat}
              aria-current={b.beat === beat ? "step" : undefined}
            >
              <span className="beat-num">{i + 1}</span> {b.label}
            </li>
          ))}
        </ol>
        <h2 ref={h} tabIndex={-1}>
          {heading}
        </h2>
        <ReadAloudToggle />
      </header>
      <div className={`scene-body ${art ? "with-art" : ""}`}>
        {art && <div className="scene-art">{art}</div>}
        <div className="scene-text">{children}</div>
      </div>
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
