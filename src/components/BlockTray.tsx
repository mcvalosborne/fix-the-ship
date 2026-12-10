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
  selected: boolean;
  inUse: boolean;
  disabled: boolean;
  onSelect: (id: string) => void;
}

/**
 * One block: drag it with a finger or mouse, or tap/click/Enter to select it and
 * then tap a gap. The pointer sensor needs 8px of movement before a drag starts,
 * so a plain tap is always a select.
 */
function Block({ block, selected, inUse, disabled, onSelect }: BlockProps) {
  const { setNodeRef, listeners, isDragging } = useDraggable({
    id: block.id,
    disabled,
  });
  const style: CSSProperties = { opacity: isDragging ? 0.4 : undefined };

  return (
    <button
      ref={setNodeRef}
      type="button"
      className={`block block-${block.kind} ${selected ? "selected" : ""} ${inUse ? "in-use" : ""}`}
      style={style}
      aria-pressed={selected}
      disabled={disabled}
      data-block={block.id}
      onClick={() => onSelect(block.id)}
      {...listeners}
    >
      <BlockFace block={block} />
      {selected && <span className="block-state">Picked</span>}
    </button>
  );
}

interface TrayProps {
  blocks: BlockInfo[];
  selected: string | null;
  inUse: string[];
  disabled: boolean;
  onSelect: (id: string) => void;
}

export function BlockTray({
  blocks,
  selected,
  inUse,
  disabled,
  onSelect,
}: TrayProps) {
  return (
    <div className="tray" role="group" aria-label="Blocks">
      {blocks.map((b) => (
        <Block
          key={b.id}
          block={b}
          selected={selected === b.id}
          inUse={inUse.includes(b.id)}
          disabled={disabled}
          onSelect={onSelect}
        />
      ))}
    </div>
  );
}
