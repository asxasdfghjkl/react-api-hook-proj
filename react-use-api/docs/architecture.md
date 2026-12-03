# 模組結構與依賴方向

1.4.0 起 `useApi` 的請求流程被拆成數個模組。這份文件記錄各模組的職責與依賴方向，避免之後又全部長回同一個檔案。

## 目錄

```
src/
├─ ApiError.ts              錯誤類別（Abort / Filtered / Handling）
├─ ApiStore.ts              回應快取 + in-flight registry，可注入
├─ ErrorReason.ts           ErrorReason / ErrorInfo 型別 + getErrorReason 分類器
├─ retry.ts                 defaultRetryOn 預設策略 + shouldRetry 判斷
├─ LoadingState.ts          enum
├─ UseApiContext.ts         React context：{ config, store }
├─ UseApiProvider.tsx       Provider（config 與 store 都可選）
├─ useApi.ts                hook：React 狀態、trigger、effect 接線
├─ useApiCache.ts           provider 下 cache 的讀取/清除
├─ index.ts                 公開匯出
├─ internal/
│  ├─ handlers.ts           callHandler：把使用者 callback 的例外包成 ApiHandlingError
│  ├─ http.ts               buildRequestConfig / filterResponse / sendRequest（含 retry）
│  ├─ makePromise.ts        deferred（settled 保證只 settle 一次）
│  ├─ RequestSubject.ts     一個請求多訂閱者（parallelKey 去重）
│  └─ runRequest.ts         一次請求的完整生命週期（cache → send → deliver → cleanup）
├─ types/
│  ├─ ApiRequestParams.ts   trigger 參數
│  ├─ ApiTrigger.ts         trigger 型別
│  ├─ HttpMethod.ts         'get' | 'post' | ...
│  ├─ UseApiConfig.ts       Provider 設定
│  └─ UseApiParams.ts       hook 選項
└─ utilities/
   ├─ cacheKey.ts           stableStringify + resolveKey
   └─ url.ts                joinUrl + resolveUrl
```

## 依賴方向

```
types ─────→ ErrorReason ─→ retry
  │              │
  ├─→ utilities ─┤
  │              ↓
  │        internal/http ─┐
  ├─→ ApiStore ← RequestSubject
  │        ↑              ├─→ internal/runRequest ─→ useApi
  │        │              │
  └─→ UseApiContext ──────┴─→ UseApiProvider / useApiCache
```

規則：

- `types/` 只依賴外部型別（axios、react）與 `ErrorReason`，**不可** import `useApi` 或 `internal/`。
- `internal/http` 不認識 React；`internal/runRequest` 只依賴 `ApiStore`、setter 與 `internal/http`。
- `useApi.ts` 只做 React 狀態、`trigger` 與 effect 接線，不直接碰 axios。
- `UseApiContext` 的值是 `{ config, store }`，預設值是全域 `defaultStore` 與空 config，因此沒有 Provider 也能運作。

## 為什麼要拆

- `useApi.ts` 原本 418 行，同時包含 hook、HTTP、快取與 config 組裝；`sendRequest` 與 cache 無法在沒有 React 的情況下測試。
- 拆分後：`internal/http.ts`（124 行）、`internal/runRequest.ts`（191 行）、`ApiStore.ts`（74 行）都能用 `bun test` 直接測；`useApi.ts` 降到 124 行。
- `runRequest` 的測試用 `Bun.serve` 起一個真實 HTTP server，不需要 DOM 或 mock axios。
- `types/` 原本反向 import `../useApi`，形成 `types → useApi → types` 的型別循環；現在 `ApiRequestParams` 只依賴 `HttpMethod`，循環消失。

## 已知限制

- **hook 層（render / Suspense）仍無自動化測試**。`runRequest` 已覆蓋請求生命週期，剩下的是 React 接線；要補需要 `happy-dom` + `@testing-library/react`。
- **每次 `trigger()` 多一次 render**：`setRequest` 觸發 render，effect 才送出請求。要消除需改成 ref-driven，但會影響 Suspense 的 throw 時機。
- **`runRequest` 191 行**仍是單一較長的函式；它只負責「一次請求」，再拆會讓 scope 參數變多，暫不處理。
- **`ApiStore` 的 cache 沒有 TTL**，只有 100 筆上限與 LRU 淘汰。

## 相關

- [API reference](./api-reference.md)
- [打包與 Node 解析](./packaging.md)
