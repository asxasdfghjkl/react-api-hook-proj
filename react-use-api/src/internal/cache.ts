import type { AxiosResponse } from 'axios';
import type { RequestSubject } from './RequestSubject';

const CACHE_LIMIT = 100;

export const cacheStore = new Map<string, AxiosResponse<any>>();
export const parallelStore = new Map<
	string,
	RequestSubject<AxiosResponse<any>>
>();

/**
 * Clear Api Cache data
 * @param cacheKey if empty remove all cache data
 */
export function clearApiCache(cacheKey?: string) {
	if (cacheKey) {
		cacheStore.delete(cacheKey);
	} else {
		cacheStore.clear();
	}
}

export function writeCache(key: string, response: AxiosResponse<any>) {
	// Re-insert so eviction follows the most recently used order.
	cacheStore.delete(key);
	cacheStore.set(key, response);
	while (cacheStore.size > CACHE_LIMIT) {
		const oldest = cacheStore.keys().next().value;
		if (oldest === undefined) break;
		cacheStore.delete(oldest);
	}
}
