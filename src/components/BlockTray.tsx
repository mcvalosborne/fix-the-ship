import { useDraggable } from "@dnd-kit/core";
import type { CSSProperties } from "react";

export type BlockKind = "action" | "condition";

export interface BlockInfo {
  id: string;
  label: string;
  kind: BlockKind;
}

/** Shape, colour AND a word tag mark the kind, so colour is never the only signal. */
export function BlockFace({ block }: { block: BlockInfo }) {
  return (
    <>
      <span className="block-tag">
        {block.kind === "action" ? "DO" : "CHECK"}
      </span>
      <span className="block-label">{block.label}</span>
    </>
  );
}

interface BlockProps {
  block: BlockInfo;
  inUse: boolean;
  glow: boolean;
  disabled: boolean;
  onPick: (id: string) => void;
}

/**
 * One block: tap, click or press Enter and it goes straight into its gap (each
 * block fits only one gap). Or drag it there. The pointer sensor needs 8px of
 * movement before a drag starts, so a plain tap is always a pick.
 */
function Block({ block, inUse, glow, disabled, onPick }: BlockProps) {
  const { setNodeRef, listeners, isDragging } = useDraggable({ id: block.id, disabled });
  const style: CSSProperties = { opacity: isDragging ? 0.4 : undefined };
  const gap = block.kind === 'action' ? 'DO' : 'CHECK';

  return (
    <button
      ref={setNodeRef}
      type="button"
      className={`block block-${block.kind} ${inUse ? 'in-use' : ''} ${glow ? 'glow' : ''}`}
      style={style}
      disabled={disabled}
      data-block={block.id}
      aria-label={`${gap} ${block.label}${inUse ? ', in the rule' : `. Put in the ${gap} gap`}`}
      onClick={() => onPick(block.id)}
      {...listeners}
    >
      <BlockFace block={block} />
    </button>
  );
}

interface TrayProps {
  blocks: BlockInfo[];
  inUse: string[];
  glow: string[];
  disabled: boolean;
  onPick: (id: string) => void;
}

export function BlockTray({ blocks, inUse, glow, disabled, onPick }: TrayProps) {
  return (
    <div className="tray" role="group" aria-label="Blocks">
      {blocks.map((b) => (
        <Block
          key={b.id}
          block={b}
          inUse={inUse.includes(b.id)}
          glow={glow.includes(b.id)}
          disabled={disabled}
          onPick={onPick}
        />
      ))}
    </div>
  );
}
