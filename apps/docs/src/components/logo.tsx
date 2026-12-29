// The d and both eye cutouts share a 1:2 slope. Keep in sync with app/icon.svg.
export const agentMark =
  "M13 8H22V4L30 0V19A11 11 0 0 1 19 30H13A11 11 0 0 1 13 8Z M10 15V22A2 2 0 0 0 14 22V13Z M18 15V22A2 2 0 0 0 22 22V13Z";

export function Logo({
  size = 30,
  color = "var(--signal)",
}: {
  size?: number;
  color?: string;
}) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 32 32">
      <path fill={color} fillRule="evenodd" d={agentMark} />
    </svg>
  );
}
