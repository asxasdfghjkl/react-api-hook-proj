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

export function useApi<TPayload = any, TData = TPayload>(
	params: UseApiParams<TPayload, TData>,
) {
	const { config, store } = React.useContext(UseApiContext);
	const [data, setData] = React.useState<TData>(params.initialValue);
	const [loadingState, setLoadingState] = React.useState(LoadingState.NotInit);

	const currentRef = React.useRef<Deferred<TData> | null>(null);
	const cleanupRef = React.useRef<(() => void) | null>(null);
	const debounceRef = React.useRef<ReturnType<typeof setTimeout> | undefined>(
		undefined,
	);
	const mountedRef = React.useRef(true);
	const paramsRef = React.useRef(params);

	// Keep the latest options reachable from callbacks created once (trigger).
	React.useEffect(() => {
		paramsRef.current = params;
	});

	const trigger = React.useCallback(
		(apiParams?: ApiRequestParams) => {
			if (!mountedRef.current) {
				const aborted = makePromise<TData>();
				void aborted.promise.catch(noop);
				aborted.reject(new ApiAbortError());
				return aborted.promise;
			}

			if (debounceRef.current !== undefined) {
				clearTimeout(debounceRef.current);
				debounceRef.current = undefined;
			}

			// A superseded request must not leave its caller awaiting forever.
			const previous = currentRef.current;
			if (previous && !previous.settled) {
				previous.reject(new ApiAbortError());
			}
			cleanupRef.current?.();
			cleanupRef.current = null;

			const deferred = makePromise<TData>();
			// The hook already surfaces failures through trigger()/onError; mark the
			// promise as handled so a fire-and-forget trigger() emits no unhandled
			// rejection. Awaiting it still receives the rejection.
			void deferred.promise.catch(noop);
			currentRef.current = deferred;

			const send = () => {
				cleanupRef.current = runRequest({
					apiParams: apiParams ?? {},
					params: paramsRef.current,
					config,
					store,
					deferred,
					setData,
					setLoadingState,
				});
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
		},
		[config, store],
	);

	// Unmount: stop the debounce timer, abort the request and settle its promise.
	React.useEffect(() => {
		mountedRef.current = true;

		return () => {
			mountedRef.current = false;
			if (debounceRef.current !== undefined) {
				clearTimeout(debounceRef.current);
				debounceRef.current = undefined;
			}
			cleanupRef.current?.();
			cleanupRef.current = null;
			const current = currentRef.current;
			if (current && !current.settled) {
				current.reject(new ApiAbortError());
			}
		};
	}, []);

	if (params.suspense && loadingState === LoadingState.Pending) {
		const current = currentRef.current;
		if (current) {
			throw current.promise;
		}
	}

	return [data, loadingState, trigger] as [
		typeof data,
		typeof loadingState,
		ApiTrigger<TData>,
	];
}

const noop = () => void 0;
