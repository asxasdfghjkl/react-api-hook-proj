import { AxiosRequestConfig } from 'axios';
import { HttpMethod } from './HttpMethod';
export type ApiRequestParams = {
    params?: Record<string, any>;
    query?: Record<string, any>;
    /** Axios request body: a plain object, string, FormData, ... */
    body?: unknown;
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
