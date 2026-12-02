export type ApiErrorCode =
  | "BAD_REQUEST"
  | "FORBIDDEN"
  | "RATE_LIMITED"
  | "NOT_FOUND"
  | "INTERNAL_SERVER_ERROR";

export class AppError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
    public readonly code: ApiErrorCode,
    public readonly details?: Record<string, unknown>
  ) {
    super(message);
    this.name = "AppError";
  }
}

export class BadRequestError extends AppError {
  constructor(message: string, details?: Record<string, unknown>) {
    super(message, 400, "BAD_REQUEST", details);
    this.name = "BadRequestError";
  }
}

export class ForbiddenError extends AppError {
  constructor(message: string, details?: Record<string, unknown>) {
    super(message, 403, "FORBIDDEN", details);
    this.name = "ForbiddenError";
  }
}

export class RateLimitError extends AppError {
  constructor(message: string, details?: Record<string, unknown>) {
    super(message, 429, "RATE_LIMITED", details);
    this.name = "RateLimitError";
  }
}

export class NotFoundError extends AppError {
  constructor(message: string, details?: Record<string, unknown>) {
    super(message, 404, "NOT_FOUND", details);
    this.name = "NotFoundError";
  }
}

export function toApiError(error: unknown) {
  if (error instanceof AppError) {
    const errorBody: {
      code: ApiErrorCode;
      details?: Record<string, unknown>;
      message: string;
    } = {
      code: error.code,
      message: error.message
    };

    if (error.details) {
      errorBody.details = error.details;
    }

    return {
      body: {
        error: errorBody
      },
      status: error.statusCode
    };
  }

  console.error(error);

  return {
    body: {
      error: {
        code: "INTERNAL_SERVER_ERROR" as const,
        message: "Internal server error"
      }
    },
    status: 500
  };
}
