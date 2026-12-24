import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { CachedCode } from "@/components/home/cached-code";
import { CodeTabs } from "@/components/home/code-tabs";
import { InstallCommand } from "@/components/home/install-command";
import { RequestPreview } from "@/components/home/request-preview";
import { Logo } from "@/components/logo";
import { siteAuthor } from "@/lib/author";
import { enterDelay, enterHeadline } from "@/lib/motion";
import {
  appName,
  githubRepoUrl,
  npmPackageUrls,
  xProfileUrl,
} from "@/lib/shared";
import { cn } from "cn";

const githubUrl = githubRepoUrl();
const install = "npm i @dimah-agent/server ai";

const chatCode = `"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";

export function Chat() {
  const { messages, sendMessage } = useChat({
    transport: new DefaultChatTransport({
      api: "/api/agent/support",
    }),
  });

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void sendMessage({ text: "Hello" });
      }}
    >
      {messages.length} messages
    </form>
  );
}`;

const agentsCode = `import { openai } from "@ai-sdk/openai";
import { dimahAgent } from "@dimah-agent/server";

export const agents = dimahAgent({
  resolveSubject,
  agents: {
    support: {
      model: openai("gpt-4.1-mini"),
      policy,
      connect,
    },
  },
});`;

const routeCode = `import { agents } from "@/lib/agents";

export const POST = agents.handler;
export const GET = agents.handler;`;

const libraries = [
  {
    name: "AI SDK",
    pkg: "ai",
    body: "Runs the chat UI, the model call, streaming, and the tool loop. Keep using useChat and streamText.",
    href: "https://ai-sdk.dev",
    external: true,
  },
  {
    name: "Server",
    pkg: "@dimah-agent/server",
    body: "The server those chat requests hit. Named agents, the HTTP handler, and the tool allow-list.",
    href: "/docs",
    external: false,
  },
  {
    name: "Usage",
    pkg: "@dimah-agent/usage",
    body: "Optional. Holds credits before the model runs, then settles from provider usage.",
    href: "/docs/usage",
    external: false,
  },
] as const;

const features = [
  {
    title: "Named agents",
    body: "Define support, billing, or any other name. The browser calls that name. The model stays on the server.",
  },
  {
    title: "Tools stay filtered",
    body: "policy returns the tools this user may use. Anything else is removed before the model sees it.",
  },
  {
    title: "Credits reserved first",
    body: "With usage(), two overlapping requests cannot both spend the same balance.",
  },
  {
    title: "One server path",
    body: "The chat route and a background job start a turn the same way.",
  },
] as const;

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default function HomePage() {
  return (
    <div className="flex flex-1 flex-col">
      <section>
        <div className="mx-auto flex w-full max-w-3xl flex-col items-center px-6 pt-24 pb-12 text-center sm:pt-28 sm:pb-16">
          <h1
            className={cn(
              enterHeadline,
              "text-4xl font-semibold tracking-[-0.045em] text-balance sm:text-6xl sm:leading-[1.05]",
            )}
          >
            The server your AI SDK chat talks to
          </h1>
          <p
            className={cn(
              enterHeadline,
              "mt-5 max-w-2xl text-base leading-7 text-pretty text-fd-muted-foreground sm:text-lg sm:leading-8",
            )}
            style={enterDelay(80)}
          >
            Keep using <span className="text-fd-foreground">useChat</span> and{" "}
            <span className="text-fd-foreground">streamText</span>. dimah-agent
            is the backend those requests hit: the browser sends an agent name,
            and your server chooses the model, the tools, and whether the turn
            starts.
          </p>
          <div className={cn(enterHeadline, "mt-8")} style={enterDelay(160)}>
            <InstallCommand command={install} />
          </div>
        </div>
      </section>

      <section>
        <div className="mx-auto grid w-full max-w-6xl items-start gap-4 px-6 pb-20 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
          <CodeTabs
            items={[
              {
                id: "chat",
                label: "chat.tsx",
                code: <CachedCode code={chatCode} lang="tsx" />,
              },
              {
                id: "agents",
                label: "agents.ts",
                code: <CachedCode code={agentsCode} lang="ts" />,
              },
              {
                id: "route",
                label: "route.ts",
                code: <CachedCode code={routeCode} lang="ts" />,
              },
            ]}
          />
          <RequestPreview />
        </div>
      </section>

      <section className="border-t border-fd-border">
        <div className="mx-auto w-full max-w-6xl px-6 py-20">
          <h2 className="text-3xl font-semibold tracking-tight">
            Three libraries, one request
          </h2>
          <p className="mt-3 max-w-2xl text-fd-muted-foreground">
            The AI SDK is the primitive. dimah-agent is the app backend around
            it. usage() is only needed when the app charges.
          </p>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {libraries.map((library) => {
              const className =
                "flex h-full flex-col rounded-2xl border border-fd-border p-6 transition-colors hover:bg-fd-muted/40";
              const content = (
                <>
                  <p className="font-mono text-xs text-fd-muted-foreground">
                    {library.pkg}
                  </p>
                  <h3 className="mt-3 text-lg font-semibold">{library.name}</h3>
                  <p className="mt-2 text-sm leading-6 text-fd-muted-foreground">
                    {library.body}
                  </p>
                </>
              );

              return library.external ? (
                <a
                  key={library.pkg}
                  href={library.href}
                  target="_blank"
                  rel="noreferrer"
                  className={className}
                >
                  {content}
                </a>
              ) : (
                <Link
                  key={library.pkg}
                  href={library.href}
                  className={className}
                >
                  {content}
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section className="border-t border-fd-border">
        <div className="mx-auto w-full max-w-6xl px-6 py-20">
          <h2 className="text-3xl font-semibold tracking-tight">
            What you get
          </h2>
          <div className="mt-10 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((feature) => (
              <article key={feature.title}>
                <h3 className="font-medium">{feature.title}</h3>
                <p className="mt-2 text-sm leading-6 text-fd-muted-foreground">
                  {feature.body}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-fd-border">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-start gap-6 px-6 py-20 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-3xl font-semibold tracking-tight">
              Mount an agent in a few minutes
            </h2>
            <p className="mt-3 max-w-xl text-fd-muted-foreground">
              Create the instance, export the handler, and point useChat at
              /api/agent/support.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/docs/quickstart"
              className="inline-flex h-10 items-center gap-2 rounded-full bg-fd-primary px-5 text-sm font-medium text-fd-primary-foreground"
            >
              Quickstart
              <ArrowRight aria-hidden className="size-4" />
            </Link>
            <Link
              href="/docs"
              className="inline-flex h-10 items-center rounded-full border border-fd-border px-5 text-sm font-medium"
            >
              Documentation
            </Link>
          </div>
        </div>
      </section>

      <footer className="mt-auto border-t border-fd-border">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-6 py-8 text-sm text-fd-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <Logo />
            <span className="font-medium text-fd-foreground">{appName}</span>
            <span aria-hidden>·</span>
            <span>MIT</span>
            <span aria-hidden>·</span>
            <a
              href={siteAuthor.url}
              target="_blank"
              rel="noreferrer"
              className="hover:text-fd-foreground"
            >
              {siteAuthor.name}
            </a>
          </div>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-2">
            <Link href="/docs" className="hover:text-fd-foreground">
              Docs
            </Link>
            <Link href="/blog" className="hover:text-fd-foreground">
              Blog
            </Link>
            <a href={githubUrl} className="hover:text-fd-foreground">
              GitHub
            </a>
            <a href={npmPackageUrls[0]} className="hover:text-fd-foreground">
              npm
            </a>
            <a href={xProfileUrl} className="hover:text-fd-foreground">
              X
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
