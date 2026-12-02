/**
 * Thrown by `trigger()` when a request is superseded by a newer trigger or the
 * component unmounts before it settles.
 */
export class ApiAbortError extends Error {
	readonly code = 'ERR_CANCELED';
	readonly __CANCEL__ = true;

	constructor(message = 'Request aborted') {
		super(message);
		this.name = 'ApiAbortError';
	}
}

/**
 * Thrown when `UseApiConfig.onResponse` returns `false` for a response.
 */
export class ApiResponseFilteredError extends Error {
	constructor(readonly statusCode?: number) {
		super('Response was rejected by onResponse');
		this.name = 'ApiResponseFilteredError';
	}
}

/**
 * Wraps an error thrown by user supplied handling code
 * (`onBeforeRequest` / `onSuccess` / `onResponse` / `onError`).
 */
export class ApiHandlingError extends Error {
	constructor(readonly cause: unknown) {
		super('A request handler threw', {
			cause: cause instanceof Error ? cause : undefined,
		});
		this.name = 'ApiHandlingError';
	}
}
