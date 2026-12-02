import { describe, expect, test } from 'bun:test';
import { AxiosError } from 'axios';
import type { AxiosResponse } from 'axios';
import {
	ApiAbortError,
	ApiHandlingError,
	ApiResponseFilteredError,
} from '../src/ApiError';
import { defaultRetryOn, getErrorReason } from '../src/ErrorReason';
import { shouldRetry } from '../src/internal/retry';

function axiosError(code: string, status?: number) {
	const response: AxiosResponse | undefined =
		status === undefined
			? undefined
			: ({
					status,
					statusText: '',
					headers: {},
					config: {},
					data: null,
			  } as AxiosResponse);
	return new AxiosError('boom', code, undefined, {}, response);
}

describe('getErrorReason', () => {
	test('5xx is http_server and retryable', () => {
		const info = getErrorReason(axiosError('ERR_BAD_RESPONSE', 503));
		expect(info).toEqual({ reason: 'http_server', statusCode: 503 });
		expect(defaultRetryOn(info, null)).toBe(true);
	});

	test('4xx is http_client and not retryable', () => {
		const info = getErrorReason(axiosError('ERR_BAD_REQUEST', 404));
		expect(info).toEqual({ reason: 'http_client', statusCode: 404 });
		expect(defaultRetryOn(info, null)).toBe(false);
	});

	test('429 and 408 are retryable http_client', () => {
		for (const status of [429, 408]) {
			const info = getErrorReason(axiosError('ERR_BAD_REQUEST', status));
			expect(info).toEqual({ reason: 'http_client', statusCode: status });
			expect(defaultRetryOn(info, null)).toBe(true);
		}
	});

	test('3xx falls into http_client', () => {
		expect(getErrorReason(axiosError('ERR_BAD_REQUEST', 302))).toEqual({
			reason: 'http_client',
			statusCode: 302,
		});
	});

	test('client timeout is not retried', () => {
		for (const code of ['ECONNABORTED', 'ETIMEDOUT']) {
			const info = getErrorReason(axiosError(code));
			expect(info).toEqual({ reason: 'timeout' });
			expect(defaultRetryOn(info, null)).toBe(false);
		}
	});

	test('network failure is retryable', () => {
		const info = getErrorReason(axiosError('ERR_NETWORK'));
		expect(info).toEqual({ reason: 'network' });
		expect(defaultRetryOn(info, null)).toBe(true);
	});

	test('cancellation is recognized', () => {
		expect(getErrorReason(axiosError('ERR_CANCELED'))).toEqual({
			reason: 'canceled',
		});
		expect(getErrorReason(new ApiAbortError())).toEqual({
			reason: 'canceled',
		});
	});

	test('handler errors are handling and never retried', () => {
		const info = getErrorReason(new ApiHandlingError(new Error('nope')));
		expect(info).toEqual({ reason: 'handling' });
		expect(defaultRetryOn(info, null)).toBe(false);
	});

	test('filtered responses keep their status code', () => {
		const info = getErrorReason(new ApiResponseFilteredError(204));
		expect(info).toEqual({ reason: 'filtered', statusCode: 204 });
		expect(defaultRetryOn(info, null)).toBe(false);
	});

	test('unknown errors are unexpected', () => {
		expect(getErrorReason(new Error('plain'))).toEqual({
			reason: 'unexpected',
		});
		expect(getErrorReason(undefined)).toEqual({ reason: 'unexpected' });
	});
});

describe('shouldRetry', () => {
	const info = { reason: 'network' } as const;
	const retryOn = () => true;

	test('stops when the retry budget is exhausted', () => {
		expect(shouldRetry(0, 0, info, null, retryOn)).toBe(false);
		expect(shouldRetry(2, 2, info, null, retryOn)).toBe(false);
		expect(shouldRetry(1, 2, info, null, retryOn)).toBe(true);
	});

	test('a custom policy can veto a retryable failure', () => {
		expect(shouldRetry(0, 3, info, null, () => false)).toBe(false);
	});
});
