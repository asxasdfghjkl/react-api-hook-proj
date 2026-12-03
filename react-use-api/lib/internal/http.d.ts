import { AxiosRequestConfig, AxiosResponse } from 'axios';
import { RetryOn } from '../ErrorReason';
import { ApiRequestParams } from '../types/ApiRequestParams';
import { UseApiConfig } from '../types/UseApiConfig';
import { UseApiParams } from '../types/UseApiParams';
export declare function sendRequest(axiosRequest: AxiosRequestConfig, retry: number, retryOn: RetryOn, retryDelay: number, onResponse: (response: AxiosResponse<any>) => Promise<AxiosResponse<any>>): Promise<AxiosResponse<any>>;
export declare function filterResponse(response: AxiosResponse<any>, config: UseApiConfig): Promise<AxiosResponse<any, any, {}, any>>;
export declare function buildRequestConfig(abortController: AbortController, apiParams: ApiRequestParams, params: UseApiParams<any, any>, requestUrl: string, method: UseApiParams<any, any>['method'], config: UseApiConfig): AxiosRequestConfig<any, any>;
