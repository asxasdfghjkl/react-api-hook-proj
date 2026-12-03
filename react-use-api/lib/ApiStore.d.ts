import { AxiosResponse } from 'axios';
import { RequestSubject } from './internal/RequestSubject';
/**
 * Holds the response cache and the in-flight request registry.
 *
 * The default instance is used when no `UseApiProvider` is mounted, so hooks
 * work without any provider. Pass your own instance to `UseApiProvider` to
 * isolate caches between subtrees or between tests.
 */
export declare class ApiStore {
    readonly cacheLimit: number;
    readonly cache: Map<string, AxiosResponse<any, any, {}, any>>;
    /** @internal In-flight requests used for `parallelKey` deduplication. */
    readonly parallel: Map<string, RequestSubject<AxiosResponse<any, any, {}, any>>>;
    constructor(cacheLimit?: number);
    has(cacheKey: string): boolean;
    read(cacheKey: string): AxiosResponse<any, any, {}, any> | undefined;
    write(cacheKey: string, response: AxiosResponse<any>): void;
    delete(cacheKey: string): boolean;
    clear(cacheKey?: string): void;
    keys(): string[];
    get size(): number;
}
export declare const defaultStore: ApiStore;
/**
 * Clear Api Cache data on the default store.
 * @param cacheKey if empty remove all cache data
 */
export declare function clearApiCache(cacheKey?: string): void;
