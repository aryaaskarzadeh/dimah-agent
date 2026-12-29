"use client";

import { Check, Copy } from "lucide-react";
import { useRef, useState } from "react";

export function InstallCommand({ command }: { command: string }) {
  const [status, setStatus] = useState("");
  const codeRef = useRef<HTMLElement>(null);
  const timeoutRef = useRef<number | undefined>(undefined);

  async function copy() {
    window.clearTimeout(timeoutRef.current);
    try {
      await navigator.clipboard.writeText(command);
      setStatus("Copied");
    } catch {
      if (codeRef.current)
        window.getSelection()?.selectAllChildren(codeRef.current);
      setStatus("Copy manually");
    }
    timeoutRef.current = window.setTimeout(() => setStatus(""), 1800);
  }

  return (
    <button
      type="button"
      className="install"
      onClick={copy}
      aria-label={`Copy install command: ${command}`}
    >
      <span aria-hidden>$</span>
      <code ref={codeRef}>{command}</code>
      {status === "Copied" ? (
        <Check aria-hidden size={16} />
      ) : (
        <Copy aria-hidden size={16} />
      )}
      <span className="copy-result" role="status">
        {status}
      </span>
    </button>
  );
}
