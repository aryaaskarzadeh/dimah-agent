# @dimah-agent/server

The server backend for named agents. Use the same model and tool permissions
for streaming chat and background jobs.

```bash
npm i @dimah-agent/server ai@^7.1.15 @ai-sdk/openai
```

## Define a support agent

```ts
import { openai } from "@ai-sdk/openai";
import { dimahAgent } from "@dimah-agent/server";
import { auth } from "@/lib/auth";

export const agents = dimahAgent({
  async resolveSubject({ request }) {
    const session = await auth.api.getSession({ headers: request.headers });
    return session ? { id: session.user.id } : null;
  },
  agents: {
    support: { model: openai("gpt-4.1-mini") },
  },
});
```

Use Node.js 24+ and set `OPENAI_API_KEY` on the server. Replace the session
lookup with your app's auth. The server requires a caller and a known agent.
To enable [tools](https://agent.dimah.dev/docs/tools), provide both
`connect` and `policy`.

## Stream a reply

```ts
// app/api/agent/[...path]/route.ts
import { agents } from "@/lib/agents";

export const POST = agents.handler;
```

Point `DefaultChatTransport` at `/api/agent/support`. The
[quickstart](https://agent.dimah.dev/docs/quickstart) includes a complete
`useChat` page.

## Run a job

```ts
const { text, usage } = await agents.api.generate({
  agent: "support",
  subject: { id: userId },
  prompt: "Summarize this ticket:\n" + transcript,
  idempotencyKey: jobId,
});
```

Add [`@dimah-agent/usage`](https://agent.dimah.dev/docs/usage) for credit
reservations and duplicate turn checks across both entry points.
