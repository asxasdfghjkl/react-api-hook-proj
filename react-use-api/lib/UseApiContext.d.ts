import { default as React } from 'react';
import { ApiStore } from './ApiStore';
import { UseApiConfig } from './types/UseApiConfig';
export type UseApiContextValue = {
    config: UseApiConfig;
    store: ApiStore;
};
export declare const UseApiContext: React.Context<UseApiContextValue>;
