import { LoadingState } from './LoadingState';
import { ApiTrigger } from './types/ApiTrigger';
import { UseApiParams } from './types/UseApiParams';
export declare function useApi<TPayload = any, TData = TPayload>(params: UseApiParams<TPayload, TData>): [TData, LoadingState, ApiTrigger<TData>];
