import { ogColors } from "@/components/og/colors";

/** Lucide `bot`, the `Logo` in the header and `icon.svg`. 24×24, stroked. */
const botPaths = [
  "M12 8V4H8",
  "M2 14h2",
  "M20 14h2",
  "M15 13v2",
  "M9 13v2",
] as const;

export function BotIcon({
  size,
  color,
  strokeWidth = 2,
}: {
  size: number;
  color: string;
  strokeWidth?: number;
}) {
  return (
    <svg
      fill="none"
      height={size}
      stroke={color}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={strokeWidth}
      viewBox="0 0 24 24"
      width={size}
    >
      {botPaths.map((d) => (
        <path d={d} key={d} />
      ))}
      <rect height="12" rx="2" width="16" x="4" y="8" />
    </svg>
  );
}

/**
 * The app icon: the bot in white on an ink tile, as in `icon.svg`. The
 * corner radius keeps the favicon's 7/32 ratio.
 */
export function BrandMark({ size }: { size: number }) {
  return (
    <div
      style={{
        alignItems: "center",
        backgroundColor: ogColors.ink,
        borderRadius: Math.round((size * 7) / 32),
        display: "flex",
        flexShrink: 0,
        height: size,
        justifyContent: "center",
        width: size,
      }}
    >
      <BotIcon color={ogColors.paper} size={Math.round(size * 0.6)} />
    </div>
  );
}
