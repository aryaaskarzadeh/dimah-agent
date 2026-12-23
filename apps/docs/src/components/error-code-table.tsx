import { Fragment } from "react";
import {
  catalogEntries,
  WHEN,
  type ErrorCodeTableProps,
} from "@/lib/error-code-catalog";

/** Renders `` `code` `` spans of a plain string as inline code. */
function InlineCode({ text }: { text: string }) {
  return text.split("`").map((part, index) =>
    // The parts of one string, which never move.
    index % 2 === 1 ? (
      // eslint-disable-next-line @eslint-react/no-array-index-key
      <code key={index}>{part}</code>
    ) : (
      // eslint-disable-next-line @eslint-react/no-array-index-key
      <Fragment key={index}>{part}</Fragment>
    ),
  );
}

/**
 * The error catalog as a table: each code with its HTTP status and when it
 * is raised.
 */
export function ErrorCodeTable({ raisedBy }: ErrorCodeTableProps) {
  const entries = catalogEntries(raisedBy);

  return (
    <table>
      <thead>
        <tr>
          <th>
            <code>code</code>
          </th>
          <th>HTTP</th>
          <th>When</th>
        </tr>
      </thead>
      <tbody>
        {entries.map((entry) => (
          <tr key={entry.code}>
            <td>
              <code>{entry.code}</code>
            </td>
            <td>{entry.status}</td>
            <td>
              <InlineCode text={WHEN[entry.code]} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
