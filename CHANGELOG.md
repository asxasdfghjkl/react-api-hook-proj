# Changelog

## 1.4.0 (unreleased)

### Breaking behaviour changes

- `trigger()` now returns a promise per request. A request superseded by a newer `trigger()` or unmounted before it settles **rejects with `ApiAbortError`** instead of staying pending forever.
- `onResponse` returning `false` now **fails the request**: `loadingState` becomes `Error`, `onError` receives reason `filtered`, and the trigger promise rejects with `ApiResponseFilteredError`. It used to leave the request `Pending`.
- Auto-derived cache/parallel keys now include method, query and body. A query-less `GET` still uses the plain URL, so `clearApiCache('/users/1')` keeps working.
- `UseApiContext` now holds `{ config, store }` instead of the bare config.
- The cache is no longer a plain object: it is an `ApiStore` with a 100-entry LRU limit. `clearApiCache()` only clears the default store.

### Added

- `ApiStore`, `defaultStore`, and `useApiCache()` (`clear` / `remove` / `get` / `getData` / `has` / `keys` / `size`).
- `UseApiProvider` accepts an optional `store`; `config` is optional.
- `timeout`, `retryDelay`, `retryOn`, `ErrorReason` / `ErrorInfo`, `getErrorReason()`, `defaultRetryOn`.
- `ApiAbortError`, `ApiResponseFilteredError`, `ApiHandlingError`.
- Per-call `api.clearCache`.

### Fixed

- Two triggers in the same millisecond no longer drop the second request.
- The retry budget is counted per request; timeouts and cancellations are not retried by default.
- `RequestSubject` double-unsubscribe no longer removes another subscriber.
- Cache keys keep `Date` timestamps instead of collapsing to `{}`.
- Circular objects, `FormData` and other unserializable payloads disable cache/dedupe instead of throwing or colliding.
- Cache eviction follows access order (reads refresh recency).
- `body` accepts any Axios payload (`FormData`, strings, ...).

### Changed

- `useApi` works without a provider: it falls back to the default store and an empty config.
- `useApi` starts the request directly from `trigger()`, removing one render per request.
- Cached responses drop the adapter's `request` object; `data`, `status`, `headers` and `config` are kept.
- `react-dom` is no longer a peer dependency (the library never imported it).

## 1.3.1

Baseline before the stability and structure work.
