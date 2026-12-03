import type { AxiosResponse } from 'axios';
import React from 'react';
import { UseApiContext } from './UseApiContext';

export type ApiCache = {
	/** Removes one entry, or every entry when no key is given. */
	clear: (cacheKey?: string) => void;
	/** Removes one entry and reports whether it existed. */
	remove: (cacheKey: string) => boolean;
	/** Returns the cached Axios response. */
	get: (cacheKey: string) => AxiosResponse<any> | undefined;
	/** Returns the cached response body. */
	getData: <T = any>(cacheKey: string) => T | undefined;
	has: (cacheKey: string) => boolean;
	keys: () => string[];
	size: number;
};

/**
 * Access the cache of the nearest `UseApiProvider` (or the default global
 * store when no provider is mounted).
 */
export function useApiCache(): ApiCache {
	const { store } = React.useContext(UseApiContext);

	return React.useMemo(
		() => ({
			clear: (cacheKey?: string) => store.clear(cacheKey),
			remove: (cacheKey: string) => store.delete(cacheKey),
			get: (cacheKey: string) => store.read(cacheKey),
			getData: <T = any>(cacheKey: string) =>
				store.read(cacheKey)?.data as T | undefined,
			has: (cacheKey: string) => store.has(cacheKey),
			keys: () => store.keys(),
			get size() {
				return store.size;
			},
		}),
		[store],
	);
}
