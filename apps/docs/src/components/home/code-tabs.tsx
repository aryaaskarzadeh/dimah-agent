"use client";

import { useState, type ReactNode } from "react";
import { cn } from "cn";

export function CodeTabs({
  items,
}: {
  items: { id: string; label: string; code: ReactNode }[];
}) {
  const [active, setActive] = useState(items[0]?.id);
  const current = items.find((item) => item.id === active) ?? items[0];

  return (
    <div className="overflow-hidden rounded-2xl border border-fd-border bg-fd-card">
      <div className="flex gap-1 overflow-x-auto border-b border-fd-border px-2 py-2">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setActive(item.id)}
            className={cn(
              "rounded-lg px-3 py-1.5 font-mono text-xs transition-colors",
              item.id === current.id
                ? "bg-fd-muted text-fd-foreground"
                : "text-fd-muted-foreground hover:text-fd-foreground",
            )}
          >
            {item.label}
          </button>
        ))}
      </div>
      {current.code}
    </div>
  );
}
