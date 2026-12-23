/**
 * The landing's still of a named-agent turn: the browser sends a name, the
 * server decides, usage holds credits, then the model streams.
 */
const steps = [
  {
    label: "Browser",
    detail: "POST /api/agent/support",
    note: "Sends the agent name. Never a model or a key.",
  },
  {
    label: "Server",
    detail: "subject · policy · connect",
    note: "Owns the model, the allow-list, and whether the turn starts.",
  },
  {
    label: "Usage",
    detail: "hold 80 of 100",
    note: "Reserves every budget, or reserves none.",
  },
  {
    label: "Model",
    detail: "streamText",
    note: "Sees only the tools policy allowed.",
  },
] as const;

export function TurnPanel() {
  return (
    <div className="flex h-full flex-col gap-3">
      <div className="flex items-center justify-between px-1 text-sm">
        <span className="font-medium">Named turn</span>
        <span className="inline-flex items-center gap-2 text-fd-muted-foreground">
          <span aria-hidden className="relative flex size-1.5">
            <span className="absolute inset-0 rounded-full bg-emerald-500 opacity-75 motion-safe:animate-ping" />
            <span className="relative size-1.5 rounded-full bg-emerald-500" />
          </span>
          Server decides
        </span>
      </div>
      <ol className="flex flex-1 flex-col gap-2">
        {steps.map((step, index) => (
          <li
            key={step.label}
            className="rounded-xl border border-fd-border bg-fd-background px-4 py-3"
          >
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-[11px] font-medium tracking-wide text-fd-muted-foreground uppercase">
                {index + 1}. {step.label}
              </span>
            </div>
            <p className="mt-1 font-mono text-[0.8125rem] text-fd-foreground">
              {step.detail}
            </p>
            <p className="mt-1 text-sm leading-6 text-fd-muted-foreground">
              {step.note}
            </p>
          </li>
        ))}
      </ol>
    </div>
  );
}
