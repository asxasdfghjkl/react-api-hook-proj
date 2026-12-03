import type { AxiosRequestConfig, AxiosResponse } from 'axios';
import type { Dispatch, SetStateAction } from 'react';
import { ApiAbortError, ApiHandlingError } from '../ApiError';
import type { ApiStore } from '../ApiStore';
import { getErrorReason } from '../ErrorReason';
import { LoadingState } from '../LoadingState';
import { defaultRetryOn } from '../retry';
import type { ApiRequestParams } from '../types/ApiRequestParams';
import type { UseApiConfig } from '../types/UseApiConfig';
import type { UseApiParams } from '../types/UseApiParams';
import { resolveKey } from '../utilities/cacheKey';
import { resolveUrl } from '../utilities/url';
import { callHandler } from './handlers';
import { buildRequestConfig, filterResponse, sendRequest } from './http';
import type { Deferred } from './makePromise';
import { RequestSubject } from './RequestSubject';

export type RequestScope<TData> = {
	apiParams: ApiRequestParams;
	params: UseApiParams<any, TData>;
	config: UseApiConfig;
	store: ApiStore;
	deferred: Deferred<TData>;
	setData: Dispatch<SetStateAction<TData>>;
	setLoadingState: Dispatch<SetStateAction<LoadingState>>;
};

const noop = () => {};

/**
 * Executes one request and returns its cleanup. Extracted from the hook so the
 * whole lifecycle can be exercised without React.
 */
export function runRequest<TData>({
	apiParams,
	params,
	config,
	store,
	deferred,
	setData,
	setLoadingState,
}: RequestScope<TData>): () => void {
	const method = apiParams.api?.method ?? params.method;

	const fail = (error: unknown) => {
		if (deferred.settled) return;
		const info = getErrorReason(error);
		setLoadingState(LoadingState.Error);
		try {
			params.onError?.(error, setData, info);
		} catch (handlerError) {
			deferred.reject(new ApiHandlingError(handlerError));
			return;
		}
		deferred.reject(error);
	};

	const deliver = (response: AxiosResponse<any>) => {
		if (deferred.settled) return;

		const onSuccess = params.onSuccess;
		let value: TData;
		try {
			value = onSuccess
				? callHandler(() => onSuccess(response.data, response, apiParams))
				: (response.data as TData);
		} catch (error) {
			fail(error);
			return;
		}

		setData(value);
		setLoadingState(LoadingState.Loaded);
		deferred.resolve(value);
	};

	let requestUrl: string;
	let cacheKey: string | null;
	let parallelKey: string | null;

	try {
		requestUrl = resolveUrl(config.baseUrl, params.url, apiParams.params);
		cacheKey = resolveKey(
			apiParams.api?.cacheKey !== undefined
				? apiParams.api.cacheKey
				: params.cacheKey,
			requestUrl,
			method,
			apiParams.query,
			apiParams.body,
		);
		parallelKey = resolveKey(
			apiParams.api?.parallelKey !== undefined
				? apiParams.api.parallelKey
				: params.parallelKey,
			requestUrl,
			method,
			apiParams.query,
			apiParams.body,
		);
	} catch (error) {
		fail(error);
		return noop;
	}

	const clearCache = apiParams.api?.clearCache;
	if (typeof clearCache === 'string' && clearCache) {
		store.clear(clearCache);
	}

	if (cacheKey !== null) {
		const cached = store.read(cacheKey);
		if (cached) {
			deliver(cached);
			return noop;
		}
	}

	// no cache. sending api request
	setLoadingState(LoadingState.Pending);

	let subject =
		parallelKey !== null ? store.parallel.get(parallelKey) : undefined;

	if (!subject) {
		const abortController = new AbortController();

		let axiosRequest: AxiosRequestConfig;
		try {
			axiosRequest = buildRequestConfig(
				abortController,
				apiParams,
				params,
				requestUrl,
				method,
				config,
			);
		} catch (error) {
			fail(error);
			return noop;
		}

		const created = new RequestSubject<AxiosResponse<any>>(abortController);
		subject = created;
		if (parallelKey !== null) {
			store.parallel.set(parallelKey, created);
		}

		const retry = Math.max(0, Number(params.retry) || 0);
		const retryDelay = Math.max(0, Number(params.retryDelay) || 0);
		const retryOn = params.retryOn ?? defaultRetryOn;

		void sendRequest(axiosRequest, retry, retryOn, retryDelay, (response) =>
			filterResponse(response, config),
		)
			.then((response) => {
				if (cacheKey !== null) {
					store.write(cacheKey, response);
				}
				created.next(response);
			})
			.catch((error) => created.error(error))
			.finally(() => {
				// Only drop the entry this request owns; the key may already
				// belong to a newer in-flight request.
				if (
					parallelKey !== null &&
					store.parallel.get(parallelKey) === created
				) {
					store.parallel.delete(parallelKey);
				}
			});
	}

	const unsubscribe = subject.subscribe(deliver, fail);

	return () => {
		unsubscribe();
		// Once nobody is listening the subject aborts; drop its dedupe entry
		// immediately so the next trigger starts a fresh request instead of
		// attaching to an aborted one.
		if (subject.subscriptions === 0) {
			if (parallelKey !== null && store.parallel.get(parallelKey) === subject) {
				store.parallel.delete(parallelKey);
			}
		}
		if (!deferred.settled) {
			deferred.reject(new ApiAbortError());
		}
	};
}
