import { ErrorInfo, RetryOn } from './ErrorReason';
/**
 * Default retry policy: transient transport and server failures.
 * Timeouts are deliberately excluded because the server may already have
 * processed the request, and retrying would multiply the wait time.
 */
export declare const defaultRetryOn: RetryOn;
/**
 * @param attempt number of retries already used for the current request
 * @param retry   maximum number of retries configured for the hook
 */
export declare function shouldRetry(attempt: number, retry: number, info: ErrorInfo, error: unknown, retryOn: RetryOn): boolean;
