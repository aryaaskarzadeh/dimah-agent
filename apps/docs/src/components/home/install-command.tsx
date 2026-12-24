"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";

export function InstallCommand({ command }: { command: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(command);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  }

  return (
    <button
      type="button"
      onClick={copy}
      className="inline-flex h-11 items-center gap-3 rounded-full border border-fd-border bg-fd-background px-4 font-mono text-sm text-fd-foreground shadow-xs transition-colors hover:bg-fd-muted"
    >
      <span className="text-fd-muted-foreground">$</span>
      <span>{command}</span>
      {copied ? (
        <Check aria-hidden className="size-3.5 text-fd-muted-foreground" />
      ) : (
        <Copy aria-hidden className="size-3.5 text-fd-muted-foreground" />
      )}
      <span className="sr-only">
        {copied ? "Copied" : "Copy install command"}
      </span>
    </button>
  );
}
