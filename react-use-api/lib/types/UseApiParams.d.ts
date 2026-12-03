import { AxiosRequestConfig, AxiosResponse } from 'axios';
import { Dispatch, SetStateAction } from 'react';
import { ErrorInfo, RetryOn } from '../ErrorReason';
import { ApiRequestParams } from './ApiRequestParams';
import { HttpMethod } from './HttpMethod';
export type UseApiParams<TPayload, TData> = {
    url: string;
    method?: HttpMethod;
    initialValue: TData;
    cacheKey?: string | boolean;
    parallelKey?: string | boolean;
    suspense?: boolean;
    debounce?: number;
    /** Axios timeout in milliseconds. `0` / omitted means no client-side timeout. */
    timeout?: number;
    retry?: number;
    /** Delay in milliseconds before each retry attempt. Defaults to `0`. */
    retryDelay?: number;
    /** Decides whether a failed attempt is retried. Replaces the default policy. */
    retryOn?: RetryOn;
    onBeforeRequest?: (request: AxiosRequestConfig) => AxiosRequestConfig;
    onSuccess?: (payload: TPayload, response: AxiosResponse<any>, request: ApiRequestParams) => TData;
    onError?: (error: any, setData: Dispatch<SetStateAction<TData>>, info: ErrorInfo) => void;
};
