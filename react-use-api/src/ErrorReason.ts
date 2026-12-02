import axios from 'axios';
import {
	ApiAbortError,
	ApiHandlingError,
	ApiResponseFilteredError,
} from './ApiError';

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
export type ErrorReason =
	| 'network'
	| 'timeout'
	| 'canceled'
	| 'http_server'
	| 'http_client'
	| 'handling'
	| 'filtered'
	| 'unexpected';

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
export function getErrorReason(error: unknown): ErrorInfo {
	if (error instanceof ApiResponseFilteredError) {
		return { reason: 'filtered', statusCode: error.statusCode };
	}
	if (error instanceof ApiAbortError || axios.isCancel(error)) {
		return { reason: 'canceled' };
	}
	if (error instanceof ApiHandlingError) {
		return { reason: 'handling' };
	}
	if (axios.isAxiosError(error)) {
		if (error.code === 'ERR_CANCELED') {
			return { reason: 'canceled' };
		}
		if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
			return { reason: 'timeout' };
		}
		const statusCode = error.response?.status;
		if (typeof statusCode === 'number') {
			return {
				reason: statusCode >= 500 ? 'http_server' : 'http_client',
				statusCode,
			};
		}
		return { reason: 'network' };
	}
	return { reason: 'unexpected' };
}

/**
 * Default retry policy: transient transport and server failures.
 * Timeouts are deliberately excluded because the server may already have
 * processed the request, and retrying would multiply the wait time.
 */
export const defaultRetryOn: RetryOn = ({ reason, statusCode }) =>
	reason === 'network' ||
	reason === 'http_server' ||
	(reason === 'http_client' && (statusCode === 429 || statusCode === 408));
