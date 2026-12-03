/**
 * Deterministic JSON serialization: object keys are sorted, array order is kept.
 * `Date` values keep their timestamp instead of collapsing to `{}`.
 */
export declare function stableStringify(value: unknown): string;
export declare function hasEntries(value?: Record<string, any>): boolean;
/**
 * Resolve a `cacheKey` / `parallelKey` option into a concrete key.
 *
 * `true` means "derive from the request": the plain URL for a query-less GET
 * (keeps `clearApiCache('/users/1')` working), otherwise method + URL + query +
 * body so that different payloads never share an entry.
 *
 * Returns `null` when the payload cannot be serialized deterministically
 * (circular objects, FormData, Blob, ...). The request then skips caching and
 * deduplication instead of risking a wrong hit.
 */
export declare function resolveKey(key: string | boolean | undefined, requestUrl: string, method: string | undefined, query?: Record<string, any>, body?: unknown): string | null;
