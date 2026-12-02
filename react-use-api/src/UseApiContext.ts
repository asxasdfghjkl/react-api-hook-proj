import type { AxiosRequestConfig, AxiosResponse } from 'axios';
import React from 'react';

export type UseApiConfig = {
	baseUrl?: string;
	accessToken?: string;
	/** Default Axios timeout in milliseconds. `0` (Axios default) means no timeout. */
	timeout?: number;
	onBeforeRequest?: (request: AxiosRequestConfig) => AxiosRequestConfig;
	onResponse?: (response: AxiosResponse) => boolean | Promise<boolean>;
};

export const UseApiContext = React.createContext<UseApiConfig>({});
