import type { AxiosResponse } from 'axios';
import type { RequestSubject } from './internal/RequestSubject';

const DEFAULT_CACHE_LIMIT = 100;

/**
 * Holds the response cache and the in-flight request registry.
 *
 * The default instance is used when no `UseApiProvider` is mounted, so hooks
 * work without any provider. Pass your own instance to `UseApiProvider` to
 * isolate caches between subtrees or between tests.
 */
export class ApiStore {
	readonly cache = new Map<string, AxiosResponse<any>>();
	/** @internal In-flight requests used for `parallelKey` deduplication. */
	readonly parallel = new Map<string, RequestSubject<AxiosResponse<any>>>();

	constructor(readonly cacheLimit = DEFAULT_CACHE_LIMIT) {}

	has(cacheKey: string) {
		return this.cache.has(cacheKey);
	}

	read(cacheKey: string) {
		const response = this.cache.get(cacheKey);
		if (response === undefined) {
			return undefined;
		}
		// Refresh recency so frequently read keys survive eviction.
		this.cache.delete(cacheKey);
		this.cache.set(cacheKey, response);
		return response;
	}

	write(cacheKey: string, response: AxiosResponse<any>) {
		// The adapter's request object (XHR / ClientRequest) is not useful after
		// the fact and would keep listeners alive; everything else is kept.
		const cached = { ...response };
		delete cached.request;
		this.cache.delete(cacheKey);
		this.cache.set(cacheKey, cached);
		while (this.cache.size > this.cacheLimit) {
			const oldest = this.cache.keys().next().value;
			if (oldest === undefined) break;
			this.cache.delete(oldest);
		}
	}

	delete(cacheKey: string) {
		return this.cache.delete(cacheKey);
	}

	clear(cacheKey?: string) {
		if (cacheKey) {
			this.cache.delete(cacheKey);
		} else {
			this.cache.clear();
		}
	}

	keys() {
		return [...this.cache.keys()];
	}

	get size() {
		return this.cache.size;
	}
}

export const defaultStore = new ApiStore();

/**
 * Clear Api Cache data on the default store.
 * @param cacheKey if empty remove all cache data
 */
export function clearApiCache(cacheKey?: string) {
	defaultStore.clear(cacheKey);
}
