import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { CachedCode } from "@/components/home/cached-code";
import { InstallCommand } from "@/components/home/install-command";
import { TurnContract } from "@/components/home/turn-contract";
import { Logo } from "@/components/logo";
import { siteAuthor } from "@/lib/author";
import { enterDelay, enterHeadline } from "@/lib/motion";
import {
  appName,
  githubRepoUrl,
  npmPackageUrls,
  siteDescription,
  siteTagline,
  xProfileUrl,
} from "@/lib/shared";
import { cn } from "cn";

const githubUrl = githubRepoUrl();
const install = "npm i @dimah-agent/server ai";

const instance = `export const agents = dimahAgent({
  resolveSubject,
  agents: {
    support: { model, policy, connect },
  },
  plugins: [usage({ client, quote, toCredits, canReadBudget })],
});`;

const features = [
  {
    title: "Named agents",
    body: "The browser sends a name. The instance looks up the model, the policy, and connect.",
  },
  {
    title: "Allow-list on every step",
    body: "Tools outside policy are removed before the model sees them, including a later prepareStep.",
  },
  {
    title: "Credit hold",
    body: "usage() reserves every budget in one transaction, then settles against provider usage.",
  },
  {
    title: "One turn path",
    body: "handler and api.generate share the same subject check, plugins, and model start.",
  },
] as const;

const owns = [
  {
    title: "The app",
    items: [
      "Session and orgs",
      "Plan limits and model prices",
      "Provider keys",
      "The database",
      "The MCP client and its credential",
    ],
  },
  {
    title: "dimah-agent",
    items: [
      "Named agents on one instance",
      "Subject check before the model",
      "Tool allow-list on every step",
      "handler and api.generate on one path",
      "Credit hold and settlement, with usage()",
    ],
  },
] as const;

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default function HomePage() {
  return (
    <div className="flex flex-1 flex-col">
      <section className="border-b border-fd-border">
        <div className="mx-auto flex w-full max-w-3xl flex-col items-center px-6 pt-24 pb-16 text-center sm:pt-32 sm:pb-20">
          <p
            className={cn(
              enterHeadline,
              "rounded-full border border-fd-border bg-fd-muted/60 px-3 py-1 font-mono text-xs text-fd-muted-foreground",
            )}
          >
            @dimah-agent/server
          </p>
          <h1
            className={cn(
              enterHeadline,
              "mt-6 text-4xl font-semibold tracking-[-0.04em] text-balance sm:text-6xl",
            )}
            style={enterDelay(60)}
          >
            {siteTagline}
          </h1>
          <p
            className={cn(
              enterHeadline,
              "mt-5 max-w-xl text-base leading-7 text-pretty text-fd-muted-foreground sm:text-lg",
            )}
            style={enterDelay(120)}
          >
            {siteDescription} The AI SDK runs the model call. This library is
            the door in front of that turn.
          </p>
          <div
            className={cn(
              enterHeadline,
              "mt-8 flex flex-wrap items-center justify-center gap-3",
            )}
            style={enterDelay(180)}
          >
            <Link
              href="/docs/quickstart"
              className="inline-flex h-10 items-center gap-2 rounded-full bg-fd-primary px-5 text-sm font-medium text-fd-primary-foreground"
            >
              Quickstart
              <ArrowRight aria-hidden className="size-4" />
            </Link>
            <a
              href={githubUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-10 items-center rounded-full border border-fd-border px-5 text-sm font-medium"
            >
              GitHub
            </a>
          </div>
          <div className={cn(enterHeadline, "mt-6")} style={enterDelay(240)}>
            <InstallCommand command={install} />
          </div>
        </div>
      </section>

      <section className="border-b border-fd-border">
        <div className="mx-auto grid w-full max-w-6xl gap-8 px-6 py-16 lg:grid-cols-2 lg:items-start">
          <div className="overflow-hidden rounded-xl border border-fd-border bg-fd-card">
            <div className="border-b border-fd-border px-4 py-3">
              <p className="font-mono text-xs text-fd-muted-foreground">
                lib/agents.ts
              </p>
            </div>
            <CachedCode code={instance} lang="ts" />
          </div>
          <TurnContract />
        </div>
      </section>

      <section className="border-b border-fd-border">
        <div className="mx-auto w-full max-w-6xl px-6 py-16">
          <h2 className="text-2xl font-semibold tracking-tight">
            What the instance owns
          </h2>
          <div className="mt-8 grid gap-px overflow-hidden rounded-xl border border-fd-border bg-fd-border sm:grid-cols-2">
            {features.map((feature) => (
              <article key={feature.title} className="bg-fd-background p-6">
                <h3 className="font-medium">{feature.title}</h3>
                <p className="mt-2 text-sm leading-6 text-fd-muted-foreground">
                  {feature.body}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="border-b border-fd-border">
        <div className="mx-auto grid w-full max-w-6xl gap-10 px-6 py-16 md:grid-cols-2">
          {owns.map((column) => (
            <div key={column.title}>
              <h2 className="text-lg font-semibold">{column.title}</h2>
              <ul className="mt-4 space-y-2.5 text-sm leading-6 text-fd-muted-foreground">
                {column.items.map((item) => (
                  <li key={item} className="flex gap-2">
                    <span
                      aria-hidden
                      className="mt-2 size-1 shrink-0 rounded-full bg-fd-foreground"
                    />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section>
        <div className="mx-auto flex w-full max-w-6xl flex-col items-start gap-4 px-6 py-16 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">
              Read the turn path
            </h2>
            <p className="mt-2 text-sm text-fd-muted-foreground">
              Subject, admit, connect, policy, then the model.
            </p>
          </div>
          <Link
            href="/docs/turn"
            className="inline-flex h-10 items-center gap-2 rounded-full bg-fd-primary px-5 text-sm font-medium text-fd-primary-foreground"
          >
            The turn
            <ArrowRight aria-hidden className="size-4" />
          </Link>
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
