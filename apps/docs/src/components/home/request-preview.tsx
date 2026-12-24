const steps = [
  {
    who: "Browser",
    title: "POST /api/agent/support",
    body: "useChat sends messages and the agent name. It does not send a model or a key.",
  },
  {
    who: "dimah-agent",
    title: "Check the turn",
    body: "Read the session, look up support, filter tools, and reserve credits if usage() is on.",
  },
  {
    who: "AI SDK",
    title: "streamText",
    body: "The model runs on the server. The browser gets the UI message stream.",
  },
] as const;

/** What happens after the chat UI sends a message. */
export function RequestPreview() {
  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border border-fd-border bg-fd-card">
      <div className="border-b border-fd-border px-4 py-3">
        <p className="text-sm font-medium">One chat message</p>
        <p className="mt-1 text-sm text-fd-muted-foreground">
          The browser names the agent. The server does the rest.
        </p>
      </div>
      <ol className="flex flex-1 flex-col divide-y divide-fd-border">
        {steps.map((step, index) => (
          <li key={step.who} className="flex gap-3 px-4 py-4">
            <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-fd-muted font-mono text-xs">
              {index + 1}
            </span>
            <div>
              <p className="text-xs font-medium tracking-wide text-fd-muted-foreground uppercase">
                {step.who}
              </p>
              <p className="mt-1 font-mono text-sm">{step.title}</p>
              <p className="mt-1 text-sm leading-6 text-fd-muted-foreground">
                {step.body}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
