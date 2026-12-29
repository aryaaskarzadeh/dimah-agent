import type { BaseLayoutProps } from "fumadocs-ui/layouts/shared";
import { ArrowUpRight } from "lucide-react";
import { Logo } from "@/components/logo";
import { appName, exampleUrl, githubRepoUrl } from "./shared";

export function baseOptions(inDocs = false): BaseLayoutProps {
  return {
    nav: {
      title: (
        <span className="flex items-center gap-2 text-[19px] font-semibold tracking-[-0.05em]">
          <Logo />
          {appName}
        </span>
      ),
    },
    githubUrl: githubRepoUrl(),
    links: [
      {
        text: "Docs",
        url: "/docs",
        active: "nested-url",
        on: inDocs ? "nav" : "all",
      },
      { text: "Blog", url: "/blog", active: "nested-url" },
      {
        text: (
          <span className="inline-flex items-center gap-1">
            Example <ArrowUpRight aria-hidden className="size-3.5!" />
          </span>
        ),
        url: exampleUrl,
        external: true,
      },
    ],
  };
}
