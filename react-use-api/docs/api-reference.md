# API Reference

Complete reference for `@asxasdfghjkl/react-use-api` v1.4.0. Every statement below is derived from `react-use-api/src`; behaviour that may surprise you is listed under [Caveats](#caveats).

- [`useApi`](#useapi)
- [`ApiRequestParams`](#apirequestparams)
- [`UseApiProvider` / `UseApiConfig`](#useapiprovider--useapiconfig)
- [`LoadingState`](#loadingstate)
- [`clearApiCache`](#clearapicache)
- [Errors](#errors)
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
| `initialValue` | `TData` | yes | Initial state passed to `useState`; later changes are ignored. |
| `method` | `'get' \| 'post' \| 'put' \| 'patch' \| 'delete'` | no | Overridden by `trigger({ api: { method } })` when present. |
| `cacheKey` | `string \| boolean` | no | See [keys](#how-keys-are-resolved). |
| `parallelKey` | `string \| boolean` | no | See [keys](#how-keys-are-resolved). |
| `debounce` | `number` | no | Milliseconds. Uses the global `setTimeout`, so it also works during SSR. |
| `timeout` | `number` | no | Axios timeout in milliseconds. On a cache hit the network is skipped, so no timer starts. |
| `retry` | `number` | no | Extra attempts after the first failure, counted per request. |
| `retryOn` | `(info: ErrorInfo, error: unknown) => boolean` | no | Replaces the default policy. Defaults to `defaultRetryOn` (see [Errors](#errors)). |
| `suspense` | `boolean` | no | Throws the current promise while `loadingState === LoadingState.Pending`. |
| `onBeforeRequest` | `(config: AxiosRequestConfig) => AxiosRequestConfig` | no | Runs after `UseApiConfig.onBeforeRequest`. Skipped on a cache hit. |
| `onSuccess` | `(payload: TPayload, response: AxiosResponse, request: ApiRequestParams) => TData` | no | Return value is stored in `data`. A thrown error is handled by `onError` with reason `handling`. |
| `onError` | `(error: any, setData: Dispatch<SetStateAction<TData>>, info: ErrorInfo) => void` | no | Called before the trigger promise rejects. Throwing inside it rejects with `ApiHandlingError`. |

### Timeout resolution

```
trigger({ requestConfig: { timeout } })  →  hook params.timeout  →  config.timeout  →  Axios default (0)
```

`0` (or omitted at every level) means **no client-side timeout**: a request that never gets an answer stays `Pending` until the transport itself fails.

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
| `requestConfig` | Spread into the Axios request config first; its `url`, `method`, `data` and `signal` are then overwritten by the hook. `timeout` is respected. |
| `api.*` | Per-call override of the hook's `cacheKey` / `parallelKey` / `method`. `api.clearCache` deletes that cache key before the request runs. |

`url` is not accepted in `ApiRequestParams` — the URL always comes from the hook option (with `{params}` substitution).

## `UseApiProvider` / `UseApiConfig`

```tsx
<UseApiProvider config={config}>{children}</UseApiProvider>
```

| Field | Type | Notes |
| --- | --- | --- |
| `baseUrl` | `string` | Prefix for relative URLs. Joined with exactly one `/`. |
| `accessToken` | `string` | Sets `Authorization: Bearer <token>`; a header with the same name passed via `requestConfig.headers` is overwritten. |
| `timeout` | `number` | Default Axios timeout for every hook below the provider. Overridden by `params.timeout` and `requestConfig.timeout`. |
| `onBeforeRequest` | `(config) => config` | Runs before the hook-level `onBeforeRequest`. |
| `onResponse` | `(response) => boolean \| Promise<boolean>` | Return `false` to drop the response; the request then fails with reason `filtered`. |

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

- `clearApiCache()` drops every entry.
- `clearApiCache('/users/1')` deletes one entry. The argument must be the **resolved** key: the explicit string you passed, or the derived key when `cacheKey: true`.
- `trigger({ api: { clearCache: '/users/1' } })` deletes that key before the request runs, without calling `clearApiCache()` yourself.
- The cache holds at most 100 responses; the oldest entry is evicted on overflow.

### Derived key format

With `cacheKey: true` / `parallelKey: true` the key is derived from the request:

| Request | Key |
| --- | --- |
| query-less `GET` | the resolved URL (unchanged from 1.3.x) |
| `GET` with `query` | `get <url>?<stable-json>` |
| any other method or a `body` | `<method> <url>[?<stable-json>][ <stable-json>]` |

Object keys are sorted before serialization, so `{ a: 1, b: 2 }` and `{ b: 2, a: 1 }` produce the same key.

## Errors

Every failure is classified into a stable `ErrorReason`, exposed to `onError` as the third argument and via `getErrorReason()`.

### `ErrorReason` / `ErrorInfo`

```ts
type ErrorReason =
	| 'network'
	| 'timeout'
	| 'canceled'
	| 'http_server'
	| 'http_client'
	| 'handling'
	| 'filtered'
	| 'unexpected';

type ErrorInfo = {
	reason: ErrorReason;
	statusCode?: number;
};
```

| Reason | `statusCode` | Source | Retried by default |
| --- | --- | --- | --- |
| `network` | — | Axios error without a response (`ERR_NETWORK`, …) | yes |
| `timeout` | — | client-side timeout (`ECONNABORTED` / `ETIMEDOUT`) | no |
| `canceled` | — | internal `AbortController` (`ApiAbortError`), `ERR_CANCELED` | no |
| `http_server` | `>= 500` | `error.response` | yes |
| `http_client` | `< 500` | `error.response` (includes 3xx, 408, 429) | only `408` / `429` |
| `handling` | — | `onBeforeRequest` / `onSuccess` / `onResponse` / `onError` threw | no |
| `filtered` | the dropped response | `onResponse` returned `false` | no |
| `unexpected` | — | anything that is neither Axios nor a wrapped handler error | no |

### `getErrorReason(error)`

```ts
function getErrorReason(error: unknown): ErrorInfo;
```

Classifies any error the hook produces. The original error is never wrapped, so `error.response?.status`, `error.config` and `axios.isAxiosError()` keep working.

```ts
try {
	await load();
} catch (error) {
	if (getErrorReason(error).reason === 'timeout') {
		// ...
	}
}
```

### `defaultRetryOn(info)`

```ts
function defaultRetryOn(info: ErrorInfo): boolean;
```

Returns `true` for `network`, `http_server`, and `http_client` with status `408` or `429`. Pass it explicitly when you only want to add a condition:

```tsx
retry: 3,
retryOn: (info, error) => defaultRetryOn(info) && !isMyKnownFailure(error),
```

Providing `retryOn` replaces the default entirely; the hook does not OR them together.

### Error classes

| Class | When |
| --- | --- |
| `ApiAbortError` | a trigger was superseded, or the component unmounted, before the request settled. `code` is `ERR_CANCELED` and `__CANCEL__` is `true`, so `axios.isCancel()` also works. |
| `ApiResponseFilteredError` | `onResponse` returned `false`. `statusCode` is the dropped response's status. |
| `ApiHandlingError` | user handling code threw. The original error is available as `cause`. |

## Behaviour details

### Request lifecycle

1. `trigger(apiParams?)` allocates a monotonically increasing request id and a per-request deferred, then stores the request in state.
2. The effect keyed on that id resolves the URL and keys, then serves the cache or starts a request.
3. When `parallelKey` resolves to a key, an in-flight `RequestSubject` is reused and every subscriber receives the same response.
4. On success the response is cached (if a key exists) and pushed to every subscriber; on failure every subscriber receives the error and its own promise rejects.
5. When the request settles, the dedupe entry is removed only if it still belongs to that request.

The effect only depends on the request id, so changing `url` or another hook option after mount does not refetch; the next `trigger()` picks up the new values.

### Promise semantics

- Calling `trigger()` twice in a row rejects the first promise with `ApiAbortError` and resolves/rejects the second.
- Unmounting with a request in flight rejects it with `ApiAbortError`.
- A request superseded before its `debounce` delay elapsed also rejects with `ApiAbortError`.
- The hook attaches an internal no-op `catch` to every returned promise, so fire-and-forget `trigger()` calls never produce unhandled rejections. `await` still receives the failure.
- `AbortError` rejections never reach `onError`, because the error belongs to a request nobody is waiting for anymore.

### How keys are resolved

Both `cacheKey` and `parallelKey` use the same rule, preferring the per-call value:

```
trigger({ api })  →  hook params  →  disabled
```

| Value | Result |
| --- | --- |
| `undefined` (both levels) | feature disabled |
| `false` | disabled |
| `true` | derived from method + resolved URL + query + body (see [derived key format](#derived-key-format)) |
| `'some-string'` | that literal string |

### Retry

`retry: 2` means up to **3** attempts per request. The budget is local to the request, so the next `trigger()` starts fresh again.

```
attempt 0 fails → retryOn(info)? → attempt 1
attempt 1 fails → retryOn(info)? → attempt 2
attempt 2 fails → reject
```

`retryOn` receives the normalized `ErrorInfo` and the raw error. The default policy never retries `timeout`, `canceled`, `handling`, `filtered` or plain `4xx`.

### Timeout

There is no timeout unless you configure one. With no timeout, a server that accepts the connection but never answers leaves the hook in `Pending` indefinitely — the client never gives up on its own.

Axios applies `timeout` differently per adapter: total duration for XHR/fetch, socket inactivity for the Node http adapter.

### Suspense

```tsx
const [data] = useApi({ url, initialValue: null, suspense: true });
```

While pending, the hook throws the current request's promise. React catches it in the nearest `<Suspense>`; when the promise settles the component renders again. Requires a `<Suspense>` boundary above the component — without one the throw crashes the render tree.

## Caveats

Verified against the current source; all are current behaviour, not proposals.

- **`extra` is only passed through.** The hook never reads it, but it is included in the `request` argument of `onSuccess`, so it works as per-call context.
- **`onResponse` returning `false` fails the request.** The response is discarded, `loadingState` becomes `Error`, `onError` receives reason `filtered`, and the trigger promise rejects with `ApiResponseFilteredError`.
- **Cache and dedupe state are module-global**, shared by every hook instance. The cache is capped at 100 entries with FIFO eviction and has no TTL.
- **Cache hits skip `onBeforeRequest`.** The network config is only built when a request is actually sent.
- **`timeout` alone cannot recover a stuck request.** Without a timeout and without unmounting, a hanging request stays `Pending` forever.
- **Deduplicated requests share one retry budget**, because retries happen once on the owning `RequestSubject`.
- **`initialValue` is only read on the first render.**
