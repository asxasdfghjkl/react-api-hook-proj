import { AxiosResponse } from 'axios';
import { RequestSubject } from './RequestSubject';
export declare const cacheStore: Map<string, AxiosResponse<any, any, {}, any>>;
export declare const parallelStore: Map<string, RequestSubject<AxiosResponse<any, any, {}, any>>>;
/**
 * Clear Api Cache data
 * @param cacheKey if empty remove all cache data
 */
export declare function clearApiCache(cacheKey?: string): void;
export declare function writeCache(key: string, response: AxiosResponse<any>): void;
