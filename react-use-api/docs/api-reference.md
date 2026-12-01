# API Reference

Complete reference for `@asxasdfghjkl/react-use-api` v1.3.1. Every statement below is derived from `react-use-api/src`; behaviour that may surprise you is listed under [Caveats](#caveats).

- [`useApi`](#useapi)
- [`ApiRequestParams`](#apirequestparams)
- [`UseApiProvider` / `UseApiConfig`](#useapiprovider--useapiconfig)
- [`LoadingState`](#loadingstate)
- [`clearApiCache`](#clearapicache)
- [Behaviour details](#behaviour-details)
- [Caveats](#caveats)

## `useApi`

```ts
function useApi<TPayload = any, TData = TPayload>(
	params: UseApiParams<TPayload, TData>
): [TData, LoadingState, (apiParams?: ApiRequestParams) => Promise<TData>];
```

### `UseApiParams<TPayload, TData>`

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `url` | `string` | yes | `{name}` tokens are replaced from `trigger({ params })`. A URL not matching `^([a-zA-Z]+:)?//` is prefixed with `UseApiConfig.baseUrl`. |
| `initialValue` | `TData` | yes | Initial state and the value restored by a manual `setData` fallback. |
| `method` | `'get' \| 'post' \| 'put' \| 'patch' \| 'delete'` | no | Overridden by `trigger({ api: { method } })` when present. |
| `cacheKey` | `string \| boolean` | no | See [keys](#how-keys-are-resolved). |
| `parallelKey` | `string \| boolean` | no | See [keys](#how-keys-are-resolved). |
| `debounce` | `number` | no | Milliseconds. Uses `window.setTimeout`, so it is browser-only. |
| `retry` | `number` | no | Extra attempts after the first failure. Compared against a counter that lives for the lifetime of the hook. |
| `suspense` | `boolean` | no | Throws the current promise while `loadingState === LoadingState.Pending`. |
| `onBeforeRequest` | `(config: AxiosRequestConfig) => AxiosRequestConfig` | no | Runs after `UseApiConfig.onBeforeRequest`. |
| `onSuccess` | `(payload: TPayload, response: AxiosResponse, request: ApiRequestParams) => TData` | no | Return value is stored in `data`. A thrown error is handled by `onError`. |
| `onError` | `(error: any, setData: Dispatch<SetStateAction<TData>>) => void` | no | Called before the trigger promise rejects. |

### `TData` vs `TPayload`

`TPayload` is the response body shape, `TData` is what the hook stores. They differ only when `onSuccess` transforms the payload. Defaults: `TPayload = any`, `TData = TPayload`.

## `ApiRequestParams`

```ts
type ApiRequestParams = {
	params?: Record<string, any>;
	query?: Record<string, any>;
	body?: Record<string, any>;
	extra?: Record<string, any>;
	requestConfig?: AxiosRequestConfig;
	api?: {
		cacheKey?: string | boolean;
		parallelKey?: string | boolean;
		method?: 'get' | 'post' | 'put' | 'patch' | 'delete';
		clearCache?: string;
	};
};
```

| Field | Applied to |
| --- | --- |
| `params` | `url` placeholder substitution: `{id}` → `params.id`. |
| `query` | Axios `params`. Merged as `{ ...query, ...requestConfig.params }`, so `requestConfig.params` wins on conflicts. |
| `body` | Axios `data`. |
| `requestConfig` | Spread into the Axios request config first; its `url`, `method`, `data` and `signal` are then overwritten by the hook. |
| `api.*` | Per-call override of the hook's `cacheKey` / `parallelKey` / `method`. |

`url` is not accepted in `ApiRequestParams` — the URL always comes from the hook option (with `{params}` substitution).

## `UseApiProvider` / `UseApiConfig`

```tsx
<UseApiProvider config={config}>{children}</UseApiProvider>
```

| Field | Type | Notes |
| --- | --- | --- |
| `baseUrl` | `string` | Prefix for relative URLs. Joined with exactly one `/`. |
| `accessToken` | `string` | Sets `Authorization: Bearer <token>`; a header with the same name passed via `requestConfig.headers` is overwritten. |
| `onBeforeRequest` | `(config) => config` | Runs before the hook-level `onBeforeRequest`. |
| `onResponse` | `(response) => boolean \| Promise<boolean>` | Return `false` to drop the response. |

`UseApiProvider` is optional: without it the context is `{}`, so only absolute URLs work and no token is attached. The provider only supplies configuration — it performs no request and holds no state.

## `LoadingState`

```ts
enum LoadingState {
	NotInit = -1,
	Pending = 0,
	Loaded = 1,
	Error = 2,
}
```

Initial state is `NotInit`. Cached hits go straight from `NotInit` to `Loaded` without passing through `Pending`.

## `clearApiCache`

```ts
function clearApiCache(cacheKey?: string): void;
```

- `clearApiCache()` replaces the whole cache object, dropping every entry.
- `clearApiCache('/users/1')` deletes one entry. The argument must be the **resolved** cache key: the explicit string you passed, or the final URL when `cacheKey: true`.

## Behaviour details

### Request lifecycle

1. `trigger(apiParams?)` stores a new request object with a timestamp used as the effect key.
2. A `useEffect` keyed on that timestamp builds the URL, resolves cache/dedupe keys, and either serves the cache or issues the request.
3. A module-level `Map` of in-flight requests is consulted when `parallelKey` resolves to a key; concurrent subscribers attach to the same `RequestSubject`.
4. On success the response is cached (if a key exists) and pushed to every subscriber; on failure the hook rethrows to `onError` and rejects the promise.

### How keys are resolved

Both `cacheKey` and `parallelKey` use the same rule, preferring the per-call value:

```
trigger({ api })  →  hook params  →  disabled
```

| Value | Result |
| --- | --- |
| `undefined` (both levels) | feature disabled |
| `false` | disabled |
| `true` | final resolved URL |
| `'some-string'` | that literal string |

### Promise semantics

`trigger()` returns the promise created by `makePromise`, which is replaced on every new trigger. Consequences:

- Calling `trigger()` twice without awaiting leaves the first promise pending forever; the second becomes the one that resolves.
- `debounce` wraps the promise: the returned promise resolves only after `send()` runs and its inner promise settles. A debounced call that is superseded still leaves the earlier promise pending.

### Retry

`retry: 2` means up to **3** attempts total for a failed request. The counter (`retryCountRef`) is never reset, so with `retry: 2` a hook retries the first failure twice, then never again for the rest of its lifetime.

### Suspense

```tsx
const [data] = useApi({ url, initialValue: null, suspense: true });
```

While pending, the hook throws `apiPromise.current`. React catches it in the nearest `<Suspense>`; when the promise settles the component renders again. Requires a `<Suspense>` boundary above the component — without one the throw crashes the render tree.

## Caveats

Verified against the current source; all are current behaviour, not proposals.

- **`extra` is not used anywhere.** It is declared in `ApiRequestParams` but never read.
- **`api.clearCache` is not used anywhere.** Use `clearApiCache()` instead.
- **`onResponse` returning `false` leaves the promise unsettled.** The response is discarded before `RequestSubject.next()`, so `data` is never set, `loadingState` stays `Pending`, and `trigger()`'s promise never resolves or rejects.
- **The retry counter is never reset** (see above).
- **Cache stores whole `AxiosResponse` objects** in a module-global object; there is no TTL, size limit or eviction. Keys are shared across components.
- **`debounce` uses `window.setTimeout`**, so the debounced path is browser-only (SSR would throw at `trigger()` time).
- **Cleanup deletes the parallel entry but never aborts the request.** The `AbortController` created internally has no exposed `abort()`; unmounting a component does not cancel a request in flight.
- **The effect depends only on the request timestamp.** Changing `params.url` (or any other option) after mount does not refetch; the next `trigger()` picks up the new values because the callback reads `params` from the render closure of the effect run.
