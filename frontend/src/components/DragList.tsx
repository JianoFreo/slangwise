import { useState, type ReactNode } from "react";
import { cx } from "./ui";

/**
 * Drag-to-reorder list (HTML5 DnD) with keyboard/touch fallback buttons.
 * Calls onReorder with the new id order; the parent persists it.
 */
export default function DragList<T>({
  items, getId, render, onReorder, className,
}: { items: T[]; getId: (t: T) => string; render: (t: T, handle: ReactNode) => ReactNode; onReorder: (ids: string[]) => void; className?: string }) {
  const [dragging, setDragging] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const ids = items.map(getId);
  const move = (from: number, to: number) => {
    if (to < 0 || to >= ids.length || from === to) return;
    const next = [...ids];
    const [x] = next.splice(from, 1);
    next.splice(to, 0, x);
    onReorder(next);
  };
  return (
    <ul className={cx("space-y-2", className)}>
      {items.map((it, i) => {
        const id = getId(it);
        const handle = (
          <span className="flex shrink-0 items-center gap-0.5">
            <span className="cursor-grab px-1 text-stone-400 select-none" aria-hidden title="Drag to reorder">⠿</span>
            <button type="button" className="rounded px-1 text-xs text-stone-400 hover:bg-stone-100 hover:text-ink disabled:opacity-30" disabled={i === 0} onClick={(e) => { e.stopPropagation(); move(i, i - 1); }} aria-label="Move up">▲</button>
            <button type="button" className="rounded px-1 text-xs text-stone-400 hover:bg-stone-100 hover:text-ink disabled:opacity-30" disabled={i === items.length - 1} onClick={(e) => { e.stopPropagation(); move(i, i + 1); }} aria-label="Move down">▼</button>
          </span>
        );
        return (
          <li
            key={id} draggable
            onDragStart={(e) => { setDragging(id); e.dataTransfer.effectAllowed = "move"; e.stopPropagation(); }}
            onDragOver={(e) => { if (dragging && ids.includes(dragging)) { e.preventDefault(); e.stopPropagation(); setOver(id); } }}
            onDrop={(e) => { e.preventDefault(); e.stopPropagation(); if (dragging) move(ids.indexOf(dragging), i); setDragging(null); setOver(null); }}
            onDragEnd={() => { setDragging(null); setOver(null); }}
            className={cx("rounded-2xl transition", dragging === id && "opacity-40", over === id && dragging !== id && "ring-2 ring-brand-500")}
          >
            {render(it, handle)}
          </li>
        );
      })}
    </ul>
  );
}
