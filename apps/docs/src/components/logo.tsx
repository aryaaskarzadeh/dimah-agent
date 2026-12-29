// Shared by the wordmark, server illustration, and social images.
export const agentMark =
  "M11 1h6v3h-2v3h7v2h2v4h3v6h-3v3h-2v2H6v-2H4v-3H1v-6h3V9h2V7h7V4h-2z M9 13v5h3v-5z M16 13v5h3v-5z";

export function Logo({
  size = 30,
  color = "var(--signal)",
}: {
  size?: number;
  color?: string;
}) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 28 26">
      <path fill={color} fillRule="evenodd" d={agentMark} />
    </svg>
  );
}
