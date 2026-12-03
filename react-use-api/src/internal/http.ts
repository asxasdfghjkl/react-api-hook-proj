import type { AxiosRequestConfig, AxiosResponse } from 'axios';
import axios from 'axios';
import { ApiHandlingError, ApiResponseFilteredError } from '../ApiError';
import type { RetryOn } from '../ErrorReason';
import { getErrorReason } from '../ErrorReason';
import { shouldRetry } from '../retry';
import type { ApiRequestParams } from '../types/ApiRequestParams';
import type { UseApiConfig } from '../types/UseApiConfig';
import type { UseApiParams } from '../types/UseApiParams';
import { callHandler } from './handlers';

export async function sendRequest(
	axiosRequest: AxiosRequestConfig,
	retry: number,
	retryOn: RetryOn,
	onResponse: (response: AxiosResponse<any>) => Promise<AxiosResponse<any>>,
): Promise<AxiosResponse<any>> {
	let attempt = 0;

	while (true) {
		try {
			return await onResponse(await axios(axiosRequest));
		} catch (error) {
			const info = getErrorReason(error);
			if (!shouldRetry(attempt, retry, info, error, retryOn)) {
				throw error;
			}
			attempt += 1;
		}
	}
}

export async function filterResponse(
	response: AxiosResponse<any>,
	config: UseApiConfig,
) {
	if (typeof config.onResponse !== 'function') {
		return response;
	}

	let keep: boolean;
	try {
		keep = await config.onResponse(response);
	} catch (error) {
		throw new ApiHandlingError(error);
	}
	if (!keep) {
		throw new ApiResponseFilteredError(response.status);
	}
	return response;
}

export function buildRequestConfig(
	abortController: AbortController,
	apiParams: ApiRequestParams,
	params: UseApiParams<any, any>,
	requestUrl: string,
	method: UseApiParams<any, any>['method'],
	config: UseApiConfig,
) {
	let axiosRequest: AxiosRequestConfig = {
		...apiParams.requestConfig,
		url: requestUrl,
		params: { ...apiParams.query, ...apiParams.requestConfig?.params },
		method,
		data: apiParams.body,
		signal: abortController.signal,
	};

	if (config.accessToken) {
		axiosRequest.headers = {
			...axiosRequest.headers,
			Authorization: `Bearer ${config.accessToken}`,
		};
	}

	const onBeforeRequest = config.onBeforeRequest;
	if (typeof onBeforeRequest === 'function') {
		axiosRequest = callHandler(() => onBeforeRequest(axiosRequest));
	}
	const paramsOnBeforeRequest = params.onBeforeRequest;
	if (typeof paramsOnBeforeRequest === 'function') {
		axiosRequest = callHandler(() => paramsOnBeforeRequest(axiosRequest));
	}

	const timeout =
		apiParams.requestConfig?.timeout ?? params.timeout ?? config.timeout;
	if (typeof timeout === 'number' && timeout > 0) {
		axiosRequest.timeout = timeout;
	}

	return axiosRequest;
}
