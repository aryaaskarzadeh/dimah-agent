import {
  ArrowRight,
  ArrowUpRight,
  Box,
  ShieldCheck,
  Coins,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { CachedCode } from "@/components/home/cached-code";
import { CodeTabs } from "@/components/home/code-tabs";
import { InstallCommand } from "@/components/home/install-command";
import { ServerArt } from "@/components/home/server-art";
import { Logo } from "@/components/logo";
import { siteAuthor } from "@/lib/author";
import { appName, exampleUrl, githubRepoUrl, gitConfig } from "@/lib/shared";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

const topics = [
  {
    icon: Box,
    title: "Named agents",
    href: "/docs/agents",
    body: "Give each agent its own model and instructions behind a single route.",
  },
  {
    icon: ShieldCheck,
    title: "Tool permissions",
    href: "/docs/tools",
    body: "Choose which tools each user can access at every step.",
  },
  {
    icon: Coins,
    title: "Credit holds",
    href: "/docs/usage",
    body: "Add the usage plugin to reserve credits and settle the actual cost.",
  },
];

const examples = [
  {
    label: "agents.ts",
    code: `import { dimahAgent } from "@dimah-agent/server";
import { openai } from "@ai-sdk/openai";
import { resolveSubject, connect } from "./support";

export const agents = dimahAgent({
  resolveSubject,
  agents: {
    support: {
      model: openai("gpt-4.1-mini"),
      connect,
      policy: () => ({ tools: ["search_code"] }),
    },
  },
});`,
  },
  {
    label: "route.ts",
    code: `// app/api/agent/[...path]/route.ts
import { agents } from "@/lib/agents";

export const POST = agents.handler;`,
  },
  {
    label: "chat.tsx",
    code: `"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";

export function useSupportChat() {
  return useChat({
    transport: new DefaultChatTransport({
      api: "/api/agent/support",
    }),
  });
}`,
  },
  {
    label: "job.ts",
    code: `import { agents } from "@/lib/agents";

export async function summarize(userId: string, jobId: string) {
  const { text } = await agents.api.generate({
    agent: "support",
    subject: { id: userId },
    prompt: "Summarize how the search tool works.",
    idempotencyKey: jobId,
  });

  return text;
}`,
  },
];

export default function HomePage() {
  return (
    <>
      <div className="landing">
        <section className="hero">
          <div className="hero-copy">
            <h1>
              The server your
              <br />
              AI SDK chat talks to<span>.</span>
            </h1>
            <p>
              The browser sends an agent name. Your server chooses the model,
              controls the tools, and decides whether the turn starts.
            </p>
            <div className="hero-actions">
              <Link href="/docs/quickstart" className="start-link">
                Get started <ArrowRight aria-hidden size={17} />
              </Link>
              <InstallCommand command="npm i @dimah-agent/server ai" />
            </div>
          </div>
          <ServerArt />
        </section>

        <nav className="topics" aria-label="Core concepts">
          {topics.map(({ icon: Icon, href, title, body }) => (
            <Link key={href} href={href} className="topic">
              <div className="flex items-center justify-between">
                <Icon
                  className="text-(--signal)"
                  strokeWidth={1.75}
                  size={24}
                  aria-hidden
                />
                <ArrowUpRight size={17} aria-hidden />
              </div>
              <h2>{title}</h2>
              <p>{body}</p>
            </Link>
          ))}
        </nav>

        <section className="example">
          <div>
            <h2>One agent for chat and jobs.</h2>
            <p>
              Stream a reply with <code>handler</code> or call{" "}
              <code>api.generate</code> from a job. Both use the same tool
              permissions and credit checks.
            </p>
            <a
              href={exampleUrl}
              className="inline-flex items-center gap-1.5 text-sm font-medium hover:text-(--signal-ink)"
            >
              View the Next.js example <ArrowUpRight size={16} aria-hidden />
            </a>
          </div>
          <CodeTabs
            items={examples.map(({ label, code }) => ({
              label,
              code: (
                <CachedCode
                  code={code}
                  lang={label.endsWith("tsx") ? "tsx" : "ts"}
                />
              ),
            }))}
          />
        </section>
      </div>
      <footer className="site-footer">
        <div>
          <Link
            href="/"
            className="flex items-center gap-2 font-semibold tracking-tight text-fd-foreground"
          >
            <Logo size={23} /> {appName}
          </Link>
          <nav className="flex gap-5" aria-label="Footer">
            <a href={`${githubRepoUrl()}/blob/${gitConfig.branch}/LICENSE`}>
              MIT license
            </a>
            <a href={githubRepoUrl()}>GitHub</a>
            <a href={siteAuthor.url}>{siteAuthor.name}</a>
          </nav>
        </div>
      </footer>
    </>
  );
}
