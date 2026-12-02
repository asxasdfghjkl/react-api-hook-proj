import { AxiosRequestConfig, AxiosResponse } from 'axios';
import { default as React } from 'react';
import { ErrorInfo, RetryOn } from './ErrorReason';
import { LoadingState } from './LoadingState';
import { ApiRequestParams } from './types/ApiRequestParams';
export type UseApiParams<TPayload, TData> = {
    url: string;
    method?: 'get' | 'post' | 'put' | 'patch' | 'delete';
    initialValue: TData;
    cacheKey?: string | boolean;
    parallelKey?: string | boolean;
    suspense?: boolean;
    debounce?: number;
    /** Axios timeout in milliseconds. `0` / omitted means no client-side timeout. */
    timeout?: number;
    retry?: number;
    /** Decides whether a failed attempt is retried. Replaces the default policy. */
    retryOn?: RetryOn;
    onBeforeRequest?: (request: AxiosRequestConfig) => AxiosRequestConfig;
    onSuccess?: (payload: TPayload, response: AxiosResponse<any>, request: ApiRequestParams) => TData;
    onError?: (error: any, setData: React.Dispatch<React.SetStateAction<TData>>, info: ErrorInfo) => void;
};
/**
 * Clear Api Cache data
 * @param cacheKey if empty remove all cache data
 */
export declare function clearApiCache(cacheKey?: string): void;
export declare function useApi<TPayload = any, TData = TPayload>(params: UseApiParams<TPayload, TData>): [TData, LoadingState, (apiParams?: ApiRequestParams) => Promise<TData>];
