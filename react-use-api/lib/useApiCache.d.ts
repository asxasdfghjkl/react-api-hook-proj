import { AxiosResponse } from 'axios';
export type ApiCache = {
    /** Removes one entry, or every entry when no key is given. */
    clear: (cacheKey?: string) => void;
    /** Removes one entry and reports whether it existed. */
    remove: (cacheKey: string) => boolean;
    /** Returns the cached Axios response. */
    get: (cacheKey: string) => AxiosResponse<any> | undefined;
    /** Returns the cached response body. */
    getData: <T = any>(cacheKey: string) => T | undefined;
    has: (cacheKey: string) => boolean;
    keys: () => string[];
    size: number;
};
/**
 * Access the cache of the nearest `UseApiProvider` (or the default global
 * store when no provider is mounted).
 */
export declare function useApiCache(): ApiCache;
