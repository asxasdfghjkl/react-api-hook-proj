import type { AxiosRequestConfig, AxiosResponse } from 'axios';
import React from 'react';
import { ApiAbortError, ApiHandlingError } from './ApiError';
import { getErrorReason } from './ErrorReason';
import {
	cacheStore,
	clearApiCache,
	parallelStore,
	writeCache,
} from './internal/cache';
import { callHandler } from './internal/handlers';
import {
	buildRequestConfig,
	filterResponse,
	sendRequest,
} from './internal/http';
import { makePromise } from './internal/makePromise';
import type { Deferred } from './internal/makePromise';
import { RequestSubject } from './internal/RequestSubject';
import { LoadingState } from './LoadingState';
import { defaultRetryOn } from './retry';
import type { ApiRequestParams } from './types/ApiRequestParams';
import type { ApiTrigger } from './types/ApiTrigger';
import type { UseApiParams } from './types/UseApiParams';
import { UseApiContext } from './UseApiContext';
import { resolveKey } from './utilities/cacheKey';
import { resolveUrl } from './utilities/url';

type RequestState = {
	id: number;
	params?: ApiRequestParams;
};

export function useApi<TPayload = any, TData = TPayload>(
	params: UseApiParams<TPayload, TData>,
) {
	const config = React.useContext(UseApiContext);
	const [data, setData] = React.useState<TData>(params.initialValue);
	const [loadingState, setLoadingState] = React.useState(LoadingState.NotInit);
	const [request, setRequest] = React.useState<RequestState>({ id: 0 });

	const requestIdRef = React.useRef(0);
	const currentRef = React.useRef<{
		id: number;
		deferred: Deferred<TData>;
	} | null>(null);
	const debounceRef = React.useRef<ReturnType<typeof setTimeout> | undefined>(
		undefined,
	);
	const paramsRef = React.useRef(params);

	// Keep the latest options reachable from callbacks created once (trigger).
	React.useEffect(() => {
		paramsRef.current = params;
	});

	const trigger = React.useCallback((apiParams?: ApiRequestParams) => {
		if (debounceRef.current !== undefined) {
			clearTimeout(debounceRef.current);
			debounceRef.current = undefined;
		}

		// A superseded request must not leave its caller awaiting forever.
		const previous = currentRef.current;
		if (previous && !previous.deferred.settled) {
			previous.deferred.reject(new ApiAbortError());
		}

		const deferred = makePromise<TData>();
		// The hook already surfaces failures through trigger()/onError; mark the
		// promise as handled so a fire-and-forget trigger() emits no unhandled
		// rejection. Awaiting it still receives the rejection.
		void deferred.promise.catch(noop);

		const id = ++requestIdRef.current;
		currentRef.current = { id, deferred };

		const send = () => {
			setRequest({ id, params: apiParams });
			return deferred.promise;
		};

		const debounce = paramsRef.current.debounce;
		if (typeof debounce === 'number') {
			debounceRef.current = setTimeout(() => {
				debounceRef.current = undefined;
				send();
			}, debounce);
			return deferred.promise;
		}

		return send();
	}, []);

	// Unmount: drop a pending debounce and settle an in-flight trigger promise.
	React.useEffect(
		() => () => {
			if (debounceRef.current !== undefined) {
				clearTimeout(debounceRef.current);
				debounceRef.current = undefined;
			}
			const current = currentRef.current;
			if (current && !current.deferred.settled) {
				current.deferred.reject(new ApiAbortError());
			}
		},
		[],
	);

	React.useEffect(() => {
		if (request.id === 0) return;

		const current = currentRef.current;
		if (!current || current.id !== request.id) return;

		const p = paramsRef.current;
		const deferred = current.deferred;
		const apiParams = request.params ?? {};
		const method = apiParams.api?.method ?? p.method;

		const fail = (error: unknown) => {
			if (deferred.settled) return;
			const info = getErrorReason(error);
			setLoadingState(LoadingState.Error);
			try {
				p.onError?.(error, setData, info);
			} catch (handlerError) {
				deferred.reject(new ApiHandlingError(handlerError));
				return;
			}
			deferred.reject(error);
		};

		const deliver = (response: AxiosResponse<any>) => {
			if (deferred.settled) return;

			const onSuccess = p.onSuccess;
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
			requestUrl = resolveUrl(config.baseUrl, p.url, apiParams.params);
			cacheKey = resolveKey(
				apiParams.api?.cacheKey !== undefined
					? apiParams.api.cacheKey
					: p.cacheKey,
				requestUrl,
				method,
				apiParams.query,
				apiParams.body,
			);
			parallelKey = resolveKey(
				apiParams.api?.parallelKey !== undefined
					? apiParams.api.parallelKey
					: p.parallelKey,
				requestUrl,
				method,
				apiParams.query,
				apiParams.body,
			);
		} catch (error) {
			fail(error);
			return;
		}

		const clearCache = apiParams.api?.clearCache;
		if (typeof clearCache === 'string' && clearCache) {
			clearApiCache(clearCache);
		}

		if (cacheKey !== null) {
			const cached = cacheStore.get(cacheKey);
			if (cached) {
				deliver(cached);
				return;
			}
		}

		// no cache. sending api request
		setLoadingState(LoadingState.Pending);

		let subject =
			parallelKey !== null ? parallelStore.get(parallelKey) : undefined;

		if (!subject) {
			const abortController = new AbortController();

			let axiosRequest: AxiosRequestConfig;
			try {
				axiosRequest = buildRequestConfig(
					abortController,
					apiParams,
					p,
					requestUrl,
					method,
					config,
				);
			} catch (error) {
				fail(error);
				return;
			}

			const created = new RequestSubject<AxiosResponse<any>>(abortController);
			subject = created;
			if (parallelKey !== null) {
				parallelStore.set(parallelKey, created);
			}

			const retry = Math.max(0, Number(p.retry) || 0);
			const retryDelay = Math.max(0, Number(p.retryDelay) || 0);
			const retryOn = p.retryOn ?? defaultRetryOn;

			void sendRequest(axiosRequest, retry, retryOn, retryDelay, (response) =>
				filterResponse(response, config),
			)
				.then((response) => {
					if (cacheKey !== null) {
						writeCache(cacheKey, response);
					}
					created.next(response);
				})
				.catch((error) => created.error(error))
				.finally(() => {
					// Only drop the entry this request owns; the key may already
					// belong to a newer in-flight request.
					if (
						parallelKey !== null &&
						parallelStore.get(parallelKey) === created
					) {
						parallelStore.delete(parallelKey);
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
				if (
					parallelKey !== null &&
					parallelStore.get(parallelKey) === subject
				) {
					parallelStore.delete(parallelKey);
				}
			}
			if (!deferred.settled) {
				deferred.reject(new ApiAbortError());
			}
		};
	}, [request.id]);

	if (params.suspense && loadingState === LoadingState.Pending) {
		const current = currentRef.current;
		if (current) {
			throw current.deferred.promise;
		}
	}

	return [data, loadingState, trigger] as [
		typeof data,
		typeof loadingState,
		ApiTrigger<TData>,
	];
}

const noop = () => void 0;
