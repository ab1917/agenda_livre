import * as React from "react";
import { cn } from "@/lib/utils";

export type TocItem = { id: string; label: string };

export function TableOfContents({
  items,
  className,
  onNavigate,
}: {
  items: TocItem[];
  className?: string;
  onNavigate?: () => void;
}) {
  return (
    <nav className={cn("space-y-1", className)}>
      {items.map((it) => (
        <a
          key={it.id}
          href={`#${it.id}`}
          onClick={() => onNavigate?.()}
          className={cn(
            "block rounded-md px-3 py-2 text-sm",
            "text-slate-400 hover:text-white",
            "hover:bg-slate-800 transition"
          )}
        >
          {it.label}
        </a>
      ))}
    </nav>
  );
}
