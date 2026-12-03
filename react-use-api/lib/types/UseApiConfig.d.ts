import { AxiosRequestConfig, AxiosResponse } from 'axios';
export type UseApiConfig = {
    baseUrl?: string;
    accessToken?: string;
    /** Default Axios timeout in milliseconds. `0` (Axios default) means no timeout. */
    timeout?: number;
    onBeforeRequest?: (request: AxiosRequestConfig) => AxiosRequestConfig;
    onResponse?: (response: AxiosResponse) => boolean | Promise<boolean>;
};
