"use client";

import { Tabs } from "@base-ui/react/tabs";
import type { ReactNode } from "react";

export function CodeTabs({
  items,
}: {
  items: { label: string; code: ReactNode }[];
}) {
  return (
    <Tabs.Root defaultValue={items[0].label} className="code-sample">
      <Tabs.List
        aria-label="Example files"
        className="flex overflow-x-auto border-b"
      >
        {items.map(({ label }) => (
          <Tabs.Tab key={label} value={label}>
            {label}
          </Tabs.Tab>
        ))}
      </Tabs.List>
      {items.map(({ label, code }) => (
        <Tabs.Panel key={label} value={label}>
          {code}
        </Tabs.Panel>
      ))}
    </Tabs.Root>
  );
}
