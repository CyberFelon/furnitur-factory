// Throw from anywhere in a request to send a translated error: throw new HttpError(409, 'conflict.duplicate').
// `key` is a message key from src/i18n/index.js; errorHandler translates it into the request's language.
export class HttpError extends Error {
  constructor(status, key, params = {}) {
    super(key);
    this.status = status;
    this.key = key;
    this.params = params;
  }
}
