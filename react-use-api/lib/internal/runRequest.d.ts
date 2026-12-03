import { Dispatch, SetStateAction } from 'react';
import { ApiStore } from '../ApiStore';
import { LoadingState } from '../LoadingState';
import { ApiRequestParams } from '../types/ApiRequestParams';
import { UseApiConfig } from '../types/UseApiConfig';
import { UseApiParams } from '../types/UseApiParams';
import { Deferred } from './makePromise';
export type RequestScope<TData> = {
    apiParams: ApiRequestParams;
    params: UseApiParams<any, TData>;
    config: UseApiConfig;
    store: ApiStore;
    deferred: Deferred<TData>;
    setData: Dispatch<SetStateAction<TData>>;
    setLoadingState: Dispatch<SetStateAction<LoadingState>>;
};
/**
 * Executes one request and returns its cleanup. Extracted from the hook so the
 * whole lifecycle can be exercised without React.
 */
export declare function runRequest<TData>({ apiParams, params, config, store, deferred, setData, setLoadingState, }: RequestScope<TData>): () => void;
