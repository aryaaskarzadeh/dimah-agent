import { OgCard } from "@/components/og/og-card";
import { TurnPanel } from "@/components/og/turn-panel";
import { packageVersion, siteDescription, siteTagline } from "@/lib/shared";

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
      art={<TurnPanel />}
      badge={version ? `v${packageVersion}` : undefined}
      description={siteDescription}
      eyebrow={eyebrow}
      path={path}
      title={siteTagline}
    />
  );
}
