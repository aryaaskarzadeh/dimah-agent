import { cn } from "cn";
import {
  CodeBlockTab,
  CodeBlockTabs,
  CodeBlockTabsList,
  CodeBlockTabsTrigger,
} from "fumadocs-ui/components/codeblock";
import { CachedCode } from "@/components/home/cached-code";

const target = "@dimah-agent/server ai";

/** The same commands the docs generate from an `npm` code block. */
const managers = [
  { name: "npm", command: `npm i ${target}` },
  { name: "pnpm", command: `pnpm add ${target}` },
  { name: "yarn", command: `yarn add ${target}` },
  { name: "bun", command: `bun add ${target}` },
];

/** The install command with a tab per package manager, as in the docs. */
export function InstallTabs({ className }: { className?: string }) {
  return (
    <CodeBlockTabs
      defaultValue={managers[0].name}
      className={cn("my-0 overflow-hidden", className)}
    >
      <CodeBlockTabsList className="border-b border-fd-border">
        {managers.map((manager) => (
          <CodeBlockTabsTrigger key={manager.name} value={manager.name}>
            {manager.name}
          </CodeBlockTabsTrigger>
        ))}
      </CodeBlockTabsList>
      {managers.map((manager) => (
        <CodeBlockTab key={manager.name} value={manager.name}>
          <CachedCode code={manager.command} lang="bash" />
        </CodeBlockTab>
      ))}
    </CodeBlockTabs>
  );
}
