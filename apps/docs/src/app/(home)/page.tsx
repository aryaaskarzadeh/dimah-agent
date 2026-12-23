import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { TurnContract } from "@/components/home/turn-contract";
import { Logo } from "@/components/logo";
import { siteAuthor } from "@/lib/author";
import {
  appName,
  githubRepoUrl,
  npmPackageUrls,
  siteDescription,
  siteTagline,
  xProfileUrl,
} from "@/lib/shared";

const githubUrl = githubRepoUrl();

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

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
];

export default function HomePage() {
  return (
    <div className="flex flex-1 flex-col">
      <section className="border-b border-fd-border">
        <div className="mx-auto grid w-full max-w-6xl gap-12 px-6 py-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:items-center lg:py-24">
          <div>
            <p className="font-mono text-sm text-fd-primary">
              @dimah-agent/server
            </p>
            <h1 className="mt-4 text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
              {siteTagline}
            </h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-fd-muted-foreground sm:text-lg">
              {siteDescription} The AI SDK runs the model call. This library is
              the door in front of that turn.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/docs/quickstart"
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-fd-primary px-4 text-sm font-medium text-fd-primary-foreground"
              >
                Quickstart
                <ArrowRight aria-hidden className="size-4" />
              </Link>
              <a
                href={githubUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-10 items-center rounded-lg border border-fd-border px-4 text-sm font-medium"
              >
                GitHub
              </a>
            </div>
            <pre className="mt-8 overflow-x-auto rounded-lg border border-fd-border bg-fd-card px-4 py-3 font-mono text-sm">
              npm i @dimah-agent/server ai
            </pre>
          </div>
          <TurnContract />
        </div>
      </section>

      <section className="border-b border-fd-border">
        <div className="mx-auto w-full max-w-6xl px-6 py-16">
          <h2 className="text-2xl font-semibold tracking-tight">
            Two bugs a hand-written route keeps
          </h2>
          <div className="mt-8 grid gap-6 md:grid-cols-2">
            <article className="rounded-xl border border-fd-border p-6">
              <h3 className="font-medium">Check, then call</h3>
              <p className="mt-3 text-sm leading-6 text-fd-muted-foreground">
                A balance is read, then the model is called. Two overlapping
                requests both pass and both spend.{" "}
                <Link href="/docs/usage/holds" className="text-fd-primary">
                  usage()
                </Link>{" "}
                reserves every budget in one transaction, or reserves none.
              </p>
            </article>
            <article className="rounded-xl border border-fd-border p-6">
              <h3 className="font-medium">A filter on one route</h3>
              <p className="mt-3 text-sm leading-6 text-fd-muted-foreground">
                One route drops tools. The next route, or a later{" "}
                <code>prepareStep</code>, shows the model a tool the plan did
                not allow. The instance intersects the allow-list on every step.
              </p>
            </article>
          </div>
        </div>
      </section>

      <section className="border-b border-fd-border">
        <div className="mx-auto grid w-full max-w-6xl gap-8 px-6 py-16 md:grid-cols-2">
          {owns.map((column) => (
            <div key={column.title}>
              <h2 className="text-lg font-semibold">{column.title}</h2>
              <ul className="mt-4 space-y-2 text-sm leading-6 text-fd-muted-foreground">
                {column.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section>
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-6 py-12 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold">Read the turn path</h2>
            <p className="mt-1 text-sm text-fd-muted-foreground">
              Subject, admit, connect, policy, then the model.
            </p>
          </div>
          <Link
            href="/docs/turn"
            className="inline-flex items-center gap-2 text-sm font-medium text-fd-primary"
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
