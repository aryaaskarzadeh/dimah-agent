/** Stable error codes. The HTTP status is part of the contract. */
export const SERVER_ERROR_STATUS = {
  SUBJECT_REQUIRED: 401,
  AGENT_UNKNOWN: 404,
  ROUTE_NOT_FOUND: 404,
  MESSAGE_ID_REQUIRED: 400,
  INVALID_BODY: 400,
  REQUEST_TOO_LARGE: 413,
  UNSUPPORTED_MEDIA_TYPE: 415,
  METHOD_NOT_ALLOWED: 405,
  STREAM_NOT_RESUMABLE: 409,
  INTERNAL_ERROR: 500,
} as const;

export type ServerErrorCode = keyof typeof SERVER_ERROR_STATUS;

export class AgentError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, status: number, message?: string) {
    super(message ?? code);
    this.name = "AgentError";
    this.code = code;
    this.status = status;
  }
}

export function agentError(
  code: ServerErrorCode,
  message?: string,
): AgentError {
  return new AgentError(code, SERVER_ERROR_STATUS[code], message);
}

export function errorResponse(error: AgentError): Response {
  return Response.json(
    { code: error.code, message: error.message },
    { status: error.status },
  );
}

export function isAgentError(error: unknown): error is AgentError {
  return error instanceof AgentError;
}
