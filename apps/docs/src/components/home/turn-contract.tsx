const rows = [
  {
    call: "POST /api/agent/support",
    result: "UI message stream",
    note: "Session present, agent known, hold reserved",
  },
  {
    call: "No session",
    result: "401 SUBJECT_REQUIRED",
    note: "The model is not called",
  },
  {
    call: "Unknown name",
    result: "404 AGENT_UNKNOWN",
    note: "The URL names an agent on the instance",
  },
  {
    call: "Second overlapping turn",
    result: "402 QUOTA_EXCEEDED",
    note: "usage() reserved the first hold",
  },
] as const;

/** The HTTP contract of a named-agent turn. */
export function TurnContract() {
  return (
    <div className="overflow-hidden rounded-xl border border-fd-border bg-fd-card">
      <div className="flex items-center justify-between border-b border-fd-border px-4 py-3">
        <p className="font-mono text-xs text-fd-muted-foreground">
          handler contract
        </p>
        <p className="font-mono text-xs text-fd-muted-foreground">
          /api/agent/:agent
        </p>
      </div>
      <ul className="divide-y divide-fd-border">
        {rows.map((row) => (
          <li
            key={row.call}
            className="grid gap-1 px-4 py-3.5 sm:grid-cols-[1fr_auto] sm:items-baseline"
          >
            <div>
              <p className="font-mono text-sm">{row.call}</p>
              <p className="mt-1 text-sm text-fd-muted-foreground">
                {row.note}
              </p>
            </div>
            <p className="font-mono text-xs text-fd-foreground sm:text-end">
              {row.result}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
