import { KeyValueObject } from '../types/KeyValueObject';
/**
 * Deterministic JSON serialization: object keys are sorted, array order is kept.
 */
export declare function stableStringify(value: unknown): string;
export declare function hasEntries(value?: KeyValueObject): boolean;
/**
 * Resolve a `cacheKey` / `parallelKey` option into a concrete key.
 *
 * `true` means "derive from the request": the plain URL for a query-less GET
 * (keeps `clearApiCache('/users/1')` working), otherwise method + URL + query +
 * body so that different payloads never share an entry.
 */
export declare function resolveKey(key: string | boolean | undefined, requestUrl: string, method: string | undefined, query?: KeyValueObject, body?: KeyValueObject): string | null;
