import { OgCard } from "@/components/og/og-card";
import { ServerArt } from "@/components/home/server-art";
import { packageVersion } from "@/lib/shared";

export function HeroCard({
  eyebrow,
  path,
  version = true,
}: {
  eyebrow?: string;
  path?: string;
  version?: boolean;
}) {
  return (
    <OgCard
      art={
        <div style={{ display: "flex", width: 470, height: 366 }}>
          <ServerArt />
        </div>
      }
      badge={
        version && packageVersion !== "0.0.0" ? `v${packageVersion}` : undefined
      }
      eyebrow={eyebrow}
      path={path}
      title="The server your"
      titleTail="AI SDK chat talks to."
    />
  );
}
