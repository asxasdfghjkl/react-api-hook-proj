import type { ErrorInfo, RetryOn } from './ErrorReason';

/**
 * Default retry policy: transient transport and server failures.
 * Timeouts are deliberately excluded because the server may already have
 * processed the request, and retrying would multiply the wait time.
 */
export const defaultRetryOn: RetryOn = ({ reason, statusCode }) =>
	reason === 'network' ||
	reason === 'http_server' ||
	(reason === 'http_client' && (statusCode === 429 || statusCode === 408));

/**
 * @param attempt number of retries already used for the current request
 * @param retry   maximum number of retries configured for the hook
 */
export function shouldRetry(
	attempt: number,
	retry: number,
	info: ErrorInfo,
	error: unknown,
	retryOn: RetryOn,
) {
	if (attempt >= retry) {
		return false;
	}
	return retryOn(info, error);
}
