import type { AxiosRequestConfig } from 'axios';
import type { HttpMethod } from './HttpMethod';

export type ApiRequestParams = {
	params?: Record<string, any>;
	query?: Record<string, any>;
	body?: Record<string, any>;
	extra?: Record<string, any>;
	requestConfig?: AxiosRequestConfig;
	api?: {
		cacheKey?: string | boolean;
		parallelKey?: string | boolean;
		method?: HttpMethod;
		/** Clears this cache key before the request runs. */
		clearCache?: string;
	};
};
