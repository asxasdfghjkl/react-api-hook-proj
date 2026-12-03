# @asxasdfghjkl/react-use-api

> A typed React hook around Axios with response caching, in-flight request deduplication, retry, debounce and Suspense support.

`useApi` keeps the ergonomics of a hook while giving you full control over *when* a request fires: nothing is requested on mount, you call `trigger()` explicitly — or let Suspense render the pending state.

## Features

- **Explicit triggering** — no accidental requests on mount, no `useEffect` boilerplate.
- **Promise-based** — `trigger()` resolves with the response data, rejects with the error.
- **Cache** — cache by URL, by custom key, or not at all, per call.
- **Cache control** — `useApiCache()` reads or clears the provider's cache.
- **Request deduplication** — identical in-flight requests share one network call (`parallelKey`).
- **Retry** — per-request retry budget with a configurable `retryOn` policy.
- **Errors** — every failure classified into a stable `ErrorReason` (`network`, `timeout`, `http_server`, `handling`, …).
- **Timeout** — provider, hook or per-call Axios timeout.
- **Debounce** — built-in, per hook.
- **Suspense** — opt-in; throws the pending promise to the nearest `<Suspense>` boundary.
- **Typed** — generics for payload and transformed data, full `.d.ts` output.
- **Small** — no runtime dependencies besides `react` and `axios`.

## Requirements

| Peer | Version |
| --- | --- |
| `react` | `>=18.0.0` |
| `axios` | `>=1.21.0` |

Ships ESM (`lib/index.es.js`), CJS (`lib/index.cjs`) and UMD builds, with TypeScript declarations and an `exports` map so both `import` and `require` resolve correctly in Node.

## Installation

```bash
bun add @asxasdfghjkl/react-use-api axios
# or
yarn add @asxasdfghjkl/react-use-api axios
# or
npm install @asxasdfghjkl/react-use-api axios
```

## Quick start

Optionally wrap your app (or any subtree) with `UseApiProvider` so that a base URL and shared request behaviour are inherited by every `useApi` hook below it. Without a provider, hooks use an empty config and the default global cache store.

```tsx
import { UseApiProvider } from '@asxasdfghjkl/react-use-api';

export function Root() {
	return (
		<UseApiProvider config={{ baseUrl: 'https://dummyjson.com' }}>
			<App />
		</UseApiProvider>
	);
}
```

Then use the hook:

```tsx
import { LoadingState, useApi } from '@asxasdfghjkl/react-use-api';

type Product = { id: number; title: string };

export function ProductView() {
	const [product, loading, load] = useApi<Product>({
		url: '/products/{id}',
		initialValue: null,
	});

	if (loading === LoadingState.Pending) return <Spinner />;

	return (
		<button onClick={() => load({ params: { id: 1 } }).catch(console.error)}>
			Load product
		</button>
	);
}
```

`params` in the hook options are **static**; everything that varies per call belongs in the argument of `load()`.

## Return value

`useApi` returns a tuple:

```ts
const [data, loadingState, trigger] = useApi<TPayload, TData>(options);
```

| Index | Name | Type | Description |
| --- | --- | --- | --- |
| 0 | `data` | `TData` | Current data, initially `options.initialValue`. |
| 1 | `loadingState` | `LoadingState` | `NotInit` (−1), `Pending` (0), `Loaded` (1), `Error` (2). |
| 2 | `trigger` | `(params?: ApiRequestParams) => Promise<TData>` | Fires the request and returns its data. |

## Options

`useApi` accepts `url`, `initialValue`, `method`, `cacheKey`, `parallelKey`, `debounce`, `timeout`, `retry`, `retryDelay`, `retryOn`, `suspense`, `onBeforeRequest`, `onSuccess` and `onError`. `trigger()` accepts `params`, `query`, `body`, `requestConfig` and the per-call `api.*` overrides (including `api.clearCache`). The provider accepts `config` and an optional `store`:

```tsx
const store = new ApiStore(50);

<UseApiProvider config={{ baseUrl: '/api' }} store={store}>
	{children}
</UseApiProvider>;
```

Every option, default and type is documented in the [API reference](https://github.com/asxasdfghjkl/react-api-hook-proj/blob/master/react-use-api/docs/api-reference.md).

## Recipes

### POST with a body

```tsx
const [created, loading, create] = useApi<{ id: number }>({
	url: '/posts',
	method: 'post',
	initialValue: null,
});

await create({ body: { title: 'hello' }, query: { notify: true } });
```

### Cache a response

```tsx
const [user, , loadUser] = useApi({ url: '/users/{id}', initialValue: null, cacheKey: true });

await loadUser({ params: { id: 1 } }); // network
await loadUser({ params: { id: 1 } }); // served from cache, resolves synchronously
```

Clear it globally, or per key:

```ts
import { clearApiCache } from '@asxasdfghjkl/react-use-api';

clearApiCache();          // drop everything in the default store
clearApiCache('/users/1') // drop one entry (the resolved cache key)
```

Inside a component, `useApiCache` targets the nearest provider's store and can also read entries:

```tsx
import { useApiCache } from '@asxasdfghjkl/react-use-api';

function ClearCacheButton() {
	const cache = useApiCache();

	return (
		<button type="button" onClick={() => cache.clear()}>
			Clear cache
		</button>
	);
}
```

The handle is imperative: `cache.size` / `cache.keys()` read the store at call time and do not subscribe the component to cache changes.

`cache.get('/users/1')` returns the cached `AxiosResponse`; `cache.getData<User>('/users/1')` returns its body. Without a provider, `useApiCache` and `clearApiCache` both operate on the global default store.

### Deduplicate concurrent requests

```tsx
// Three components mounting at once with the same URL fire one request in total.
useApi({ url: '/products', initialValue: [], parallelKey: true });
```

Combine `cacheKey` and `parallelKey` on the same hook to get "one request, cached afterwards".

### Debounced search

```tsx
const [items, state, search] = useApi({
	url: '/search',
	initialValue: [],
	debounce: 300,
	parallelKey: true,
});

<input onChange={e => search({ query: { q: e.target.value } })} />;
```

### Suspense

```tsx
const [product] = useApi({ url: '/products/{id}', initialValue: null, suspense: true });

<Suspense fallback={<Spinner />}>
	<ProductView />
</Suspense>;
```

`suspense` only affects the render phase; the promise is still returned by `trigger()`.

### Error handling and retry

```tsx
const [data, state, load] = useApi({
	url: '/flaky',
	initialValue: null,
	timeout: 8000,
	retry: 2,
	onError: (error, setData, info) => {
		if (info.reason === 'timeout') setData({ offline: true } as any);
	},
});
```

Errors also reject the promise returned by `trigger()`, so `await load().catch(...)` works.

### Retry policy

```tsx
import { defaultRetryOn } from '@asxasdfghjkl/react-use-api';

// POST: retry only when the connection never reached the server
useApi({
	url: '/orders',
	method: 'post',
	initialValue: null,
	retry: 2,
	retryOn: info => info.reason === 'network',
});

// GET: keep the default policy, plus 503
useApi({
	url: '/feed',
	initialValue: [],
	retry: 3,
	retryOn: info =>
		defaultRetryOn(info) ||
		(info.reason === 'http_server' && info.statusCode === 503),
});
```

`defaultRetryOn` retries `network`, `http_server` and `http_client` `408` / `429`. Timeouts, cancellations and handler errors are not retried by default.

### Classifying errors

```ts
import { getErrorReason } from '@asxasdfghjkl/react-use-api';

try {
	await load();
} catch (error) {
	const { reason, statusCode } = getErrorReason(error);
	// 'network' | 'timeout' | 'canceled' | 'http_server' | 'http_client' | 'handling' | 'filtered' | 'unexpected'
}
```

Full reference, including the reason table and error classes: [`docs/api-reference.md`](https://github.com/asxasdfghjkl/react-api-hook-proj/blob/master/react-use-api/docs/api-reference.md#errors).

### Typed payload ↔ data transformation

```tsx
type ApiProduct = { id: number; title: string; price: number };
type Product = { id: number; label: string };

useApi<ApiProduct, Product>({
	url: '/products/{id}',
	initialValue: null,
	onSuccess: payload => ({ id: payload.id, label: payload.title }),
});
```

## Architecture notes

- **No request on mount.** Requests are fired only by `trigger()`. There is deliberately no `immediate`/`autoFetch` option.
- **Cache and dedupe state live in an `ApiStore`.** The default store is module-global and shared by every hook in the app; pass `store` to `UseApiProvider` to isolate. Auto keys derive from method + URL + query + body; a query-less `GET` still uses the plain URL. The cache is capped at 100 entries with LRU eviction.
- **`onResponse` returning `false` fails the request** with reason `filtered`: `loadingState` becomes `Error` and the trigger promise rejects with `ApiResponseFilteredError`.
- **No timeout by default.** Without `timeout`, a server that accepts the connection but never answers leaves the hook `Pending` indefinitely.
- **Cached responses skip the network entirely** and resolve on the next microtask.
- **Superseded or unmounted requests reject with `ApiAbortError`** and never reach `onError`.
- **Retry budgets are per request**, so a new `trigger()` starts with a fresh `retry` allowance.

Full API reference, including caveats and type definitions: [`docs/api-reference.md`](https://github.com/asxasdfghjkl/react-api-hook-proj/blob/master/react-use-api/docs/api-reference.md).

## Development

```bash
bun install
bun run --cwd react-use-api build   # tsc + vite + bundle assertions
```

The repository is a Bun workspace: `react-use-api` is the library, `demo` is a Vite playground wired to it through `workspace:*`.

## License

MIT © asxasdfghjkl
