import type { AxiosRequestConfig } from 'axios';
import type { HttpMethod } from './HttpMethod';
import type { KeyValueObject } from './KeyValueObject';

export type ApiRequestParams = {
	params?: KeyValueObject;
	query?: KeyValueObject;
	body?: KeyValueObject;
	extra?: KeyValueObject;
	requestConfig?: AxiosRequestConfig;
	api?: {
		cacheKey?: string | boolean;
		parallelKey?: string | boolean;
		method?: HttpMethod;
		/** Clears this cache key before the request runs. */
		clearCache?: string;
	};
};
