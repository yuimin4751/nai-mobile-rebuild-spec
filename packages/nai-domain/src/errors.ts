export class DomainError extends Error {
  readonly code: string;
  readonly retryable: boolean;
  readonly fieldPath: string | undefined;
  readonly details: Readonly<Record<string, unknown>> | undefined;

  constructor(
    code: string,
    message: string,
    options: {
      retryable?: boolean;
      fieldPath?: string;
      details?: Readonly<Record<string, unknown>>;
    } = {},
  ) {
    super(message);
    this.name = "DomainError";
    this.code = code;
    this.retryable = options.retryable ?? false;
    this.fieldPath = options.fieldPath;
    this.details = options.details;
  }
}

export function isDomainError(value: unknown): value is DomainError {
  return value instanceof DomainError;
}
