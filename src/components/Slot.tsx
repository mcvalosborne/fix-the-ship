import { useDroppable } from "@dnd-kit/core";
import { BlockFace, type BlockInfo, type BlockKind } from "./BlockTray.tsx";

interface Props {
  kind: BlockKind;
  block: BlockInfo | null;
  disabled: boolean;
  /** Tapping a filled gap takes its block out. */
  onActivate: (kind: BlockKind) => void;
}

export const slotId = (kind: BlockKind) => `slot-${kind}`;

/** A gap in the rule. Blocks arrive by tapping them or dragging them here. */
export function Slot({ kind, block, disabled, onActivate }: Props) {
  const { setNodeRef, isOver } = useDroppable({ id: slotId(kind) });
  const what = kind === 'action' ? 'DO gap' : 'CHECK gap';
  const name = block ? `${what}: ${block.label}. Tap to take out.` : `${what}: empty.`;

  return (
    <button
      ref={setNodeRef}
      type="button"
      className={`slot slot-${kind} ${block ? 'filled' : 'empty'} ${isOver ? 'over' : ''}`}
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
        <span className="slot-empty">{kind === 'action' ? 'DO …' : 'CHECK …'}</span>
      )}
    </button>
  );
}
