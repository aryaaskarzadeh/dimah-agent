export const SUBJECT_COOKIE = "dimah-agent-subject";
export const DEMO_SUBJECT_ID = "arya";
export const MONTHLY_LIMIT = 100;
export const TURN_HOLD = 80;

export function readSubjectId(cookieHeader: string | null): string | null {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(";")) {
    const [name, ...rest] = part.trim().split("=");
    if (name === SUBJECT_COOKIE) {
      const value = rest.join("=");
      return value.length > 0 ? decodeURIComponent(value) : null;
    }
  }
  return null;
}
