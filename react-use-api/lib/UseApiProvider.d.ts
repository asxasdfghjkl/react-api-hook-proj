import { ApiStore } from './ApiStore';
import { UseApiConfig } from './types/UseApiConfig';
import * as React from 'react';
declare interface UseApiProviderProps {
    config?: UseApiConfig;
    store?: ApiStore;
    children: React.ReactNode;
}
export declare const UseApiProvider: React.FunctionComponent<UseApiProviderProps>;
export {};
