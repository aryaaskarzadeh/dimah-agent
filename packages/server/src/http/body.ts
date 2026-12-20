import { agentError } from "../error";

/** Default chat body cap. A longer history needs a higher `maxRequestBodySize`. */
export const DEFAULT_MAX_REQUEST_BODY_SIZE = 1_048_576;

export function assertJsonContentType(request: Request): void {
  const header = request.headers.get("content-type");
  const mediaType = header?.split(";")[0]?.trim().toLowerCase();
  if (mediaType !== "application/json") {
    throw agentError(
      "UNSUPPORTED_MEDIA_TYPE",
      "The request body must be application/json.",
    );
  }
}

/**
 * Reads the body and counts bytes. A declared `Content-Length` over the cap
 * fails before the read. A body with no length is counted as it arrives.
 */
export async function readCappedBody(
  request: Request,
  maxSize: number,
): Promise<string> {
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > maxSize) {
    throw agentError(
      "REQUEST_TOO_LARGE",
      `The request body is larger than ${maxSize} bytes.`,
    );
  }
  if (request.body === null) {
    throw agentError("INVALID_BODY", "The request has no body.");
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxSize) {
      await reader.cancel().catch(() => undefined);
      throw agentError(
        "REQUEST_TOO_LARGE",
        `The request body is larger than ${maxSize} bytes.`,
      );
    }
    chunks.push(value);
  }

  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(bytes);
}
