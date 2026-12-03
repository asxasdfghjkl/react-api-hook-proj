import type { ApiRequestParams } from './ApiRequestParams';

export type ApiTrigger<TData> = (
	requestParams?: ApiRequestParams,
) => Promise<TData>;
