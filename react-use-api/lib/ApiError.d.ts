/**
 * Thrown by `trigger()` when a request is superseded by a newer trigger or the
 * component unmounts before it settles.
 */
export declare class ApiAbortError extends Error {
    readonly code = "ERR_CANCELED";
    readonly __CANCEL__ = true;
    constructor(message?: string);
}
/**
 * Thrown when `UseApiConfig.onResponse` returns `false` for a response.
 */
export declare class ApiResponseFilteredError extends Error {
    readonly statusCode?: number | undefined;
    constructor(statusCode?: number | undefined);
}
/**
 * Wraps an error thrown by user supplied handling code
 * (`onBeforeRequest` / `onSuccess` / `onResponse` / `onError`).
 */
export declare class ApiHandlingError extends Error {
    readonly cause: unknown;
    constructor(cause: unknown);
}
