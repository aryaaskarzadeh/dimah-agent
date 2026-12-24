import { cacheLife } from "next/cache";
import { cn } from "cn";
import { ServerCodeBlock } from "fumadocs-ui/components/codeblock.rsc";

/** A highlighted code block for the landing page. Highlighting runs at build time. */
export async function CachedCode({
  code,
  lang,
  className,
}: {
  code: string;
  lang: string;
  className?: string;
}) {
  "use cache";
  cacheLife("max");

  return (
    <ServerCodeBlock
      code={code}
      lang={lang}
      codeblock={{
        className: cn("border-0", className),
        viewportProps: { className: "max-h-none" },
      }}
    />
  );
}
