import type { ReactNode } from "react";
import { SiReact, SiTypescript } from "@icons-pack/react-simple-icons";
import {
  CodeBlockTab,
  CodeBlockTabsList,
  CodeBlockTabsTrigger,
} from "fumadocs-ui/components/codeblock";
import { AnimateView } from "motion/react-animate-view";
import { CachedCode } from "@/components/home/cached-code";
import { HeroCodeTabs } from "@/components/home/hero-code-tabs";
import { TurnPanel } from "@/components/home/turn-panel";
import { easeSmooth } from "@/lib/motion";

/**
 * The files of a named-agent turn: the instance, the route, and the chat.
 */
const files = [
  {
    path: "lib/agents.ts",
    lang: "ts",
    code: `import { dimahAgent } from "@dimah-agent/server";
import { usage } from "@dimah-agent/usage";

export const agents = dimahAgent({
  resolveSubject: async ({ request }) => {
    const session = await auth.api.getSession({
      headers: request.headers,
    });
    return session ? { id: session.user.id } : null;
  },
  agents: {
    support: {
      model,
      policy: () => ({ tools: ["search_code"] }),
    },
  },
  plugins: [usage({ client, quote, toCredits, canReadBudget })],
});`,
  },
  {
    path: "app/api/agent/[...path]/route.ts",
    lang: "ts",
    code: `import { agents } from "@/lib/agents";

export const POST = agents.handler;
export const GET = agents.handler;`,
  },
  {
    path: "components/chat.tsx",
    lang: "tsx",
    code: `"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";

export function Chat() {
  const { messages, sendMessage } = useChat({
    transport: new DefaultChatTransport({
      api: "/api/agent/support",
    }),
  });

  return <ChatView messages={messages} onSend={sendMessage} />;
}`,
  },
] as const;

/** One line of a fumadocs code block: 0.8125rem type at text-sm's leading. */
const LINE_HEIGHT = "calc(0.8125rem * 1.25 / 0.875)";
/** The code area stays as tall as the longest file when the tab changes. */
const codeMinHeight = `calc(${Math.max(
  ...files.map((file) => file.code.split("\n").length),
)} * ${LINE_HEIGHT} + 1.75rem)`;

/**
 * The hero's product window, one card: the turn's files in tabs on the
 * left, the turn panel on the right. Below `lg` the panel comes first.
 */
export function HeroDemo() {
  return (
    <div className="relative grid overflow-hidden rounded-2xl border border-fd-border bg-fd-card shadow-[0_24px_64px_-24px_rgb(0_0_0/0.25)] lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] dark:shadow-[0_32px_96px_-24px_rgb(0_0_0/0.9)]">
      {/* A thin warm light along the top edge. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-[8%] top-0 z-10 h-px bg-linear-to-r from-transparent via-fd-primary/80 to-transparent"
      />
      <div className="order-last min-w-0 border-t border-fd-border bg-fd-background lg:order-first lg:border-e lg:border-t-0">
        <HeroCodeTabs
          defaultValue={files[0].path}
          className="my-0 rounded-none border-0 bg-transparent"
        >
          <CodeBlockTabsList className="h-11 border-b border-fd-border">
            {files.map((file) => (
              <CodeBlockTabsTrigger
                key={file.path}
                value={file.path}
                title={file.path}
                className="px-2.5 text-[0.8125rem]"
              >
                {file.lang === "tsx" ? (
                  <SiReact aria-hidden title="" />
                ) : (
                  <SiTypescript aria-hidden title="" />
                )}
                {file.path.split("/").at(-1)}
              </CodeBlockTabsTrigger>
            ))}
          </CodeBlockTabsList>
          <AnimateView transition={{ duration: 0.25, ease: easeSmooth }}>
            <div className="grid" style={{ minHeight: codeMinHeight }}>
              {files.map((file) => (
                <CodeBlockTab
                  key={file.path}
                  value={file.path}
                  className="flex flex-col"
                >
                  <CachedCode
                    code={file.code}
                    lang={file.lang}
                    className="m-0 flex-1 rounded-none bg-transparent"
                  />
                </CodeBlockTab>
              ))}
            </div>
          </AnimateView>
        </HeroCodeTabs>
      </div>
      <section
        aria-labelledby="turn-panel-title"
        className="flex min-w-0 flex-col"
      >
        <PaneHeader>
          <h2
            id="turn-panel-title"
            className="inline-flex items-center gap-2 font-medium text-fd-foreground"
          >
            How a turn runs
          </h2>
        </PaneHeader>
        <div className="flex flex-1 flex-col p-4 sm:p-5">
          <TurnPanel />
        </div>
      </section>
    </div>
  );
}

function PaneHeader({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-11 shrink-0 items-center gap-3 border-b border-fd-border px-4 text-[0.8125rem] text-fd-muted-foreground">
      {children}
    </div>
  );
}
