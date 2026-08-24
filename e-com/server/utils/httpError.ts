/** A generic error carrying an HTTP status code, for services to throw and
 *  route handlers to translate into JSON error responses. */
export class HttpError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "HttpError";
    this.status = status;
  }
}

export const unauthorized = (msg = "Unauthorized") => new HttpError(401, msg);
export const conflict = (msg = "Conflict") => new HttpError(409, msg);
export const notFound = (msg = "Not found") => new HttpError(404, msg);
export const badRequest = (msg = "Bad request") => new HttpError(400, msg);
export const tooManyRequests = (msg = "Too many requests") => new HttpError(429, msg);
