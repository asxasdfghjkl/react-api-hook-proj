# @asxasdfghjkl/react-use-api

> A typed React hook around Axios with response caching, in-flight request deduplication, retry, debounce and Suspense support.

`useApi` keeps the ergonomics of a hook while giving you full control over *when* a request fires: nothing is requested on mount, you call `trigger()` explicitly — or let Suspense render the pending state.

## Features

- **Explicit triggering** — no accidental requests on mount, no `useEffect` boilerplate.
- **Promise-based** — `trigger()` resolves with the response data, rejects with the error.
- **Cache** — cache by URL, by custom key, or not at all, per call.
- **Request deduplication** — identical in-flight requests share one network call (`parallelKey`).
- **Retry** — automatic retries with the same configuration.
- **Debounce** — built-in, per hook.
- **Suspense** — opt-in; throws the pending promise to the nearest `<Suspense>` boundary.
- **Typed** — generics for payload and transformed data, full `.d.ts` output.
- **Small** — no runtime dependencies besides `react` and `axios`.

## Requirements

| Peer | Version |
| --- | --- |
| `react` | `>=18.0.0` |
| `react-dom` | `>=18.0.0` |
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

Wrap your app (or any subtree) with `UseApiProvider` so that a base URL and shared request behaviour are inherited by every `useApi` hook below it:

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

## Hook options (`UseApiParams`)

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `url` | `string` | — | Endpoint. `{name}` placeholders are replaced from `trigger({ params })`. Relative URLs are joined with `config.baseUrl`. |
| `initialValue` | `TData` | — | Initial and fallback data value. |
| `method` | `'get' \| 'post' \| 'put' \| 'patch' \| 'delete'` | `axios` default (`get`) | HTTP method. Can be overridden per call via `trigger({ api: { method } })`. |
| `cacheKey` | `string \| boolean` | — | `true` → key is the final URL. A string → explicit key. Omitted/`false` → no caching. |
| `parallelKey` | `string \| boolean` | — | `true` → key is the final URL. Deduplicates concurrent identical requests; every subscriber receives the same response. |
| `debounce` | `number` | — | Milliseconds to delay `trigger()`. Repeated calls reset the timer. |
| `retry` | `number` | `0` | Retry attempts after a failed request. |
| `suspense` | `boolean` | `false` | While `Pending`, throw the request promise so a `<Suspense>` boundary renders the fallback. |
| `onBeforeRequest` | `(config: AxiosRequestConfig) => AxiosRequestConfig` | — | Last-chance mutation of the Axios config, after the provider's own `onBeforeRequest`. |
| `onSuccess` | `(payload, response, request) => TData` | — | Transform the payload before it is stored. Throw inside to route to `onError`. |
| `onError` | `(error, setData) => void` | — | Receives the error and `setData` if you want to fall back to a value. |

## Trigger params (`ApiRequestParams`)

| Field | Type | Description |
| --- | --- | --- |
| `params` | `Record<string, any>` | Values for `{placeholders}` in `url`. |
| `query` | `Record<string, any>` | Query string. Merged over `requestConfig.params`. |
| `body` | `Record<string, any>` | Request body (`data` in Axios terms). |
| `requestConfig` | `AxiosRequestConfig` | Per-call Axios config (headers, `params`, `timeout`, …). Overrides hook/provider values. |
| `api.cacheKey` | `string \| boolean` | Per-call override of the hook's `cacheKey`. |
| `api.parallelKey` | `string \| boolean` | Per-call override of the hook's `parallelKey`. |
| `api.method` | `string` | Per-call override of the HTTP method. |

## Provider config (`UseApiConfig`)

| Field | Type | Description |
| --- | --- | --- |
| `baseUrl` | `string` | Prefix for relative URLs. Absolute URLs are left untouched. |
| `accessToken` | `string` | Sent as `Authorization: Bearer <token>`. |
| `onBeforeRequest` | `(config) => config` | Global mutation, e.g. adding headers. |
| `onResponse` | `(response) => boolean \| Promise<boolean>` | Return `false` to drop a response (see caveats). |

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

clearApiCache();          // drop everything
clearApiCache('/users/1') // drop one entry (the resolved cache key)
```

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
	retry: 2,
	onError: (error, setData) => {
		setData({ offline: true } as any);
	},
});
```

Errors also reject the promise returned by `trigger()`, so `await load().catch(...)` works.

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
- **Cache and dedupe state are module-global**, shared by every hook instance in the app. Keys are the final resolved URL unless you pass an explicit string.
- **`onResponse` returning `false` drops the response**: the request's promise never settles and the hook stays `Pending`. Use it to ignore stale/irrelevant payloads, not to reject them.
- **Cached responses skip the network entirely** and resolve on the next microtask.

Full API reference, including caveats and type definitions: [`docs/api-reference.md`](https://github.com/asxasdfghjkl/react-api-hook-proj/blob/master/react-use-api/docs/api-reference.md).

## Development

```bash
bun install
bun run --cwd react-use-api build   # tsc + vite + bundle assertions
```

The repository is a Bun workspace: `react-use-api` is the library, `demo` is a Vite playground wired to it through `workspace:*`.

## License

MIT © asxasdfghjkl
