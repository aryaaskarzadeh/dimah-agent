import {
  ArrowRight,
  BadgeCheck,
  Bot,
  KeyRound,
  Puzzle,
  Server,
  Shield,
  type LucideIcon,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { AuthorQuote } from "@/components/author-quote";
import { Hero } from "@/components/home/hero";
import { InstallTabs } from "@/components/home/install-tabs";
import { Logo } from "@/components/logo";
import { RevealGroup, RevealItem } from "@/components/reveal";
import { siteAuthor } from "@/lib/author";
import {
  appName,
  githubRepoUrl,
  npmPackageUrls,
  xProfileUrl,
} from "@/lib/shared";

const githubUrl = githubRepoUrl();

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

const principles: {
  icon: LucideIcon;
  title: string;
  body: string;
  href: string;
}[] = [
  {
    icon: KeyRound,
    title: "Your keys, your model",
    body: "Provider keys stay on the server. The browser sends an agent name.",
    href: "/docs/server/security",
  },
  {
    icon: Server,
    title: "The server decides",
    body: "The instance owns the model, the tools, and whether the turn starts.",
    href: "/docs/server/handler",
  },
  {
    icon: Shield,
    title: "The allow-list holds",
    body: "Tools outside policy are removed. prepareStep cannot turn them back on.",
    href: "/docs/server/tools",
  },
  {
    icon: BadgeCheck,
    title: "Credits hold first",
    body: "The usage plugin reserves every budget, or reserves none, before the provider.",
    href: "/docs/usage/holds",
  },
  {
    icon: Puzzle,
    title: "Plugins for the rest",
    body: "usage() is the first plugin. A plugin may admit or settle. It must not start the model.",
    href: "/docs/server/plugins",
  },
  {
    icon: Bot,
    title: "Ready for coding agents",
    body: "Every page in Markdown, llms.txt, and Open Graph cards for each URL.",
    href: "/docs#for-coding-agents",
  },
];

function Section({
  labelledBy,
  children,
}: {
  labelledBy: string;
  children: React.ReactNode;
}) {
  return (
    <section aria-labelledby={labelledBy} className="border-t border-fd-border">
      <div className="mx-auto w-full max-w-6xl px-6 py-20 sm:py-28">
        {children}
      </div>
    </section>
  );
}

/** A section's label in the brand color, then its title, revealed in turn. */
function SectionHeading({
  id,
  eyebrow,
  title,
}: {
  id: string;
  eyebrow: string;
  title: string;
}) {
  return (
    <RevealGroup className="mx-auto max-w-2xl text-center">
      <RevealItem>
        <p className="text-sm font-medium text-fd-primary">{eyebrow}</p>
      </RevealItem>
      <RevealItem>
        <h2
          id={id}
          className="mt-3 text-3xl font-semibold tracking-[-0.025em] text-balance sm:text-4xl"
        >
          {title}
        </h2>
      </RevealItem>
    </RevealGroup>
  );
}

/**
 * The heart of "Why I built dimah-agent" from the Introduction, as a pull
 * quote: where the idea comes from in muted ink, then what it means in full.
 */
function Story() {
  return (
    <section
      aria-labelledby="story-heading"
      className="border-t border-fd-border"
    >
      <div className="mx-auto w-full max-w-6xl px-6 py-20 sm:py-28">
        <RevealGroup gap={0.15}>
          <RevealItem>
            <h2
              id="story-heading"
              className="mb-8 text-center text-sm font-medium text-fd-muted-foreground"
            >
              Why I built dimah-agent
            </h2>
          </RevealItem>
          <RevealItem>
            <AuthorQuote size="lg">
              <p>
                <span className="text-fd-muted-foreground">
                  dimah-agent brings the Better Auth architecture to agent
                  turns.
                </span>{" "}
                You keep your users, your plans, and your keys, and dimah-agent
                defines the door in front of the AI SDK turn.
              </p>
            </AuthorQuote>
          </RevealItem>
          <RevealItem className="mt-8 flex justify-center">
            <Link
              href="/docs#why-i-built-dimah-agent"
              className="group inline-flex items-center gap-1 text-sm font-medium text-fd-muted-foreground transition-colors hover:text-fd-foreground"
            >
              Read the story
              <ArrowRight
                aria-hidden
                strokeWidth={1.75}
                className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5"
              />
            </Link>
          </RevealItem>
        </RevealGroup>
      </div>
    </section>
  );
}

export default function HomePage() {
  return (
    <div className="flex flex-1 flex-col">
      <Hero />

      <Story />

      <Section labelledBy="principles-heading">
        <SectionHeading
          id="principles-heading"
          eyebrow="Principles"
          title="Built on a few rules"
        />
        <ul className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-fd-border bg-fd-border sm:mt-14 sm:grid-cols-2 lg:grid-cols-3">
          {principles.map((principle, index) => (
            <li key={principle.title} className="bg-fd-background">
              <RevealGroup delay={(index % 3) * 0.1} className="h-full">
                <Link
                  href={principle.href}
                  className="group flex h-full flex-col p-6 transition-colors hover:bg-fd-card sm:p-8"
                >
                  <RevealItem pop className="self-start">
                    <span className="flex size-9 items-center justify-center rounded-lg border border-fd-border bg-fd-card shadow-xs transition-[translate,border-color] duration-300 group-hover:border-fd-foreground/20 motion-safe:group-hover:-translate-y-0.5">
                      <principle.icon
                        aria-hidden
                        strokeWidth={1.75}
                        className="size-4.5 text-fd-foreground"
                      />
                    </span>
                  </RevealItem>
                  <RevealItem>
                    <h3 className="mt-5 inline-flex items-center gap-1.5 font-medium">
                      {principle.title}
                      <ArrowRight
                        aria-hidden
                        strokeWidth={1.75}
                        className="size-3.5 text-fd-muted-foreground opacity-0 transition-all group-hover:translate-x-0.5 group-hover:opacity-100 group-focus-visible:opacity-100 rtl:rotate-180 rtl:group-hover:-translate-x-0.5"
                      />
                    </h3>
                    <p className="mt-2 text-sm leading-6 text-pretty text-fd-muted-foreground">
                      {principle.body}
                    </p>
                  </RevealItem>
                </Link>
              </RevealGroup>
            </li>
          ))}
        </ul>
      </Section>

      <Section labelledBy="start-heading">
        <SectionHeading
          id="start-heading"
          eyebrow="Get started"
          title="Add it to an existing app"
        />
        <RevealGroup className="mx-auto mt-10 flex max-w-md flex-col items-center gap-6">
          <RevealItem className="w-full">
            <InstallTabs className="w-full" />
          </RevealItem>
          <RevealItem>
            <Link
              href="/docs/quickstart"
              className="group inline-flex items-center gap-1 text-sm font-medium text-fd-muted-foreground transition-colors hover:text-fd-foreground"
            >
              Follow the quickstart
              <ArrowRight
                aria-hidden
                strokeWidth={1.75}
                className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5"
              />
            </Link>
          </RevealItem>
        </RevealGroup>
      </Section>

      <footer className="border-t border-fd-border">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-6 py-8 text-sm text-fd-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <Logo />
            <span className="font-medium text-fd-foreground">{appName}</span>
            <span aria-hidden>·</span>
            <span>MIT License</span>
            <span aria-hidden>·</span>
            <span>
              By{" "}
              <a
                href={siteAuthor.url}
                target="_blank"
                rel="noreferrer"
                className="transition-colors hover:text-fd-foreground"
              >
                {siteAuthor.name}
              </a>
            </span>
          </div>
          <nav
            aria-label="Footer"
            className="flex flex-wrap items-center gap-x-5 gap-y-2"
          >
            <Link
              href="/docs"
              className="transition-colors hover:text-fd-foreground"
            >
              Docs
            </Link>
            <Link
              href="/blog"
              className="transition-colors hover:text-fd-foreground"
            >
              Blog
            </Link>
            <a
              href={githubUrl}
              target="_blank"
              rel="noreferrer"
              className="transition-colors hover:text-fd-foreground"
            >
              GitHub
            </a>
            <a
              href={npmPackageUrls[0]}
              target="_blank"
              rel="noreferrer"
              className="transition-colors hover:text-fd-foreground"
            >
              npm
            </a>
            <a
              href={xProfileUrl}
              target="_blank"
              rel="noreferrer"
              className="transition-colors hover:text-fd-foreground"
            >
              X
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
