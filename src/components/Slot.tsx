import { useDroppable } from "@dnd-kit/core";
import { BlockFace, type BlockInfo, type BlockKind } from "./BlockTray.tsx";

interface Props {
  kind: BlockKind;
  block: BlockInfo | null;
  /** A block is picked and waiting to be placed. */
  armed: boolean;
  disabled: boolean;
  onActivate: (kind: BlockKind) => void;
}

export const slotId = (kind: BlockKind) => `slot-${kind}`;

/** A gap in the rule. Drop a block on it, or tap it after picking a block. Tap a filled gap to empty it. */
export function Slot({ kind, block, armed, disabled, onActivate }: Props) {
  const { setNodeRef, isOver } = useDroppable({ id: slotId(kind), disabled });
  const what = kind === "action" ? "DO gap" : "CHECK gap";
  const name = block
    ? `${what}: ${block.label}. ${armed ? "Tap to swap" : "Tap to take out"}.`
    : `${what}: empty.${armed ? " Tap to put the block here." : ""}`;

  return (
    <button
      ref={setNodeRef}
      type="button"
      className={`slot slot-${kind} ${block ? "filled" : "empty"} ${isOver ? "over" : ""} ${armed ? "armed" : ""}`}
      aria-label={name}
      disabled={disabled}
      data-slot={kind}
      onClick={() => onActivate(kind)}
    >
      {block ? (
        <span className={`block block-${kind} placed`}>
          <BlockFace block={block} />
        </span>
      ) : (
        <span className="slot-empty">
          {kind === "action" ? "DO …" : "CHECK …"}
        </span>
      )}
    </button>
  );
}
