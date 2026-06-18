export type FieldError = { field: string; message: string };

export class ApiError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
    public readonly code = "REQUEST_FAILED",
    public readonly errors?: FieldError[]
  ) {
    super(message);
    this.name = "ApiError";
  }
}
