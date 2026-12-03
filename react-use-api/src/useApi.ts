import React from 'react';
import { ApiAbortError } from './ApiError';
import { makePromise } from './internal/makePromise';
import type { Deferred } from './internal/makePromise';
import { runRequest } from './internal/runRequest';
import { LoadingState } from './LoadingState';
import type { ApiRequestParams } from './types/ApiRequestParams';
import type { ApiTrigger } from './types/ApiTrigger';
import type { UseApiParams } from './types/UseApiParams';
import { UseApiContext } from './UseApiContext';

type RequestState = {
	id: number;
	params?: ApiRequestParams;
};

export function useApi<TPayload = any, TData = TPayload>(
	params: UseApiParams<TPayload, TData>,
) {
	const { config, store } = React.useContext(UseApiContext);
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

		return runRequest({
			apiParams: request.params ?? {},
			params: paramsRef.current,
			config,
			store,
			deferred: current.deferred,
			setData,
			setLoadingState,
		});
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
