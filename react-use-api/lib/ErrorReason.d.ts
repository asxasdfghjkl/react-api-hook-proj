/**
 * Normalized reason a request failed.
 *
 * - `network`     transport failed before a response arrived
 * - `timeout`     client-side timeout (`ECONNABORTED` / `ETIMEDOUT`)
 * - `canceled`    aborted internally by the hook
 * - `http_server` response status >= 500
 * - `http_client` response status < 500 (includes 3xx, 408, 429)
 * - `handling`    user handling code threw
 * - `filtered`    `onResponse` returned `false`
 * - `unexpected`  anything that is neither Axios nor a wrapped handler error
 */
export type ErrorReason = 'network' | 'timeout' | 'canceled' | 'http_server' | 'http_client' | 'handling' | 'filtered' | 'unexpected';
export type ErrorInfo = {
    reason: ErrorReason;
    /** Only present when a response was received. */
    statusCode?: number;
};
export type RetryOn = (info: ErrorInfo, error: unknown) => boolean;
/**
 * Classify any error thrown by the hook into a stable shape.
 * Axios errors are passed through untouched, so `error.response` stays usable.
 */
export declare function getErrorReason(error: unknown): ErrorInfo;
/**
 * Default retry policy: transient transport and server failures.
 * Timeouts are deliberately excluded because the server may already have
 * processed the request, and retrying would multiply the wait time.
 */
export declare const defaultRetryOn: RetryOn;
