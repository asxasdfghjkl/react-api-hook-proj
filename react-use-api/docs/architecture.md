# 模組結構與依賴方向

1.4.0 起 `useApi` 的請求流程被拆成數個 internal 模組。這份文件記錄各模組的職責與依賴方向，避免之後又全部長回同一個檔案。

## 目錄

```
src/
├─ ApiError.ts              錯誤類別（Abort / Filtered / Handling）
├─ ErrorReason.ts           ErrorReason / ErrorInfo 型別 + getErrorReason 分類器
├─ retry.ts                 defaultRetryOn 預設策略 + shouldRetry 判斷
├─ LoadingState.ts          enum
├─ UseApiContext.ts         React context（只放 UseApiConfig）
├─ UseApiProvider.tsx       Provider
├─ useApi.ts                hook：React 狀態、trigger、request effect
├─ index.ts                 公開匯出
├─ internal/
│  ├─ cache.ts              cacheStore / parallelStore / 淘汰 / clearApiCache
│  ├─ handlers.ts           callHandler：把使用者 callback 的例外包成 ApiHandlingError
│  ├─ http.ts               buildRequestConfig / filterResponse / sendRequest（含 retry 迴圈）
│  ├─ makePromise.ts        deferred（settled 保證只 settle 一次）
│  └─ RequestSubject.ts     一個請求多訂閱者（parallelKey 去重）
├─ types/
│  ├─ ApiRequestParams.ts   trigger 參數
│  ├─ ApiTrigger.ts         trigger 型別
│  ├─ HttpMethod.ts         'get' | 'post' | ...
│  ├─ KeyValueObject.ts
│  ├─ UseApiConfig.ts       Provider 設定
│  └─ UseApiParams.ts       hook 選項
└─ utilities/
   ├─ cacheKey.ts           stableStringify + resolveKey
   └─ url.ts                joinUrl + resolveUrl
```

## 依賴方向

```
types ──────┐
ApiError ───┼─→ ErrorReason ─→ retry
            │        │
utilities ──┘        ↓
              internal/handlers → internal/http ─┐
              internal/cache ← RequestSubject    ├─→ useApi
              internal/makePromise ──────────────┘
```

規則：

- `types/` 只依賴外部型別（axios、react）與 `ErrorReason`，**不可** import `useApi` 或 `internal/`。
- `internal/` 之間只允許單向依賴；`http` 不認識 React。
- `useApi.ts` 是唯一同時碰 React 與 transport 的檔案，維持在 orchestration 層級。

## 為什麼要拆

- `useApi.ts` 原本 418 行，同時包含 hook、HTTP、快取與 config 組裝；`sendRequest` 與 cache 無法在沒有 React 的情況下測試。
- 拆分後 `src/internal/http.ts`（93 行）與 `src/internal/cache.ts`（33 行）都能用 `bun test` 直接測，`useApi.ts` 降到 279 行。
- `types/` 原本反向 import `../useApi`，形成 `types → useApi → types` 的型別循環；現在 `ApiRequestParams` 只依賴 `HttpMethod`，循環消失。

## 已知限制（第二階段候選）

- `cacheStore` / `parallelStore` 仍是 module singleton：無法隔離測試，也無法在同一 app 切出不同 cache 網域。下一步可改成 `createStore()` 由 Provider 持有，並保留預設 singleton 維持相容。
- `useApi` 的 request effect 仍約 160 行；若要再拆，需要先引入一個 request scope 物件，否則參數會過多。
- 尚無 hook 層測試（需要 DOM 測試環境或把核心抽成不依賴 React 的 client）。

## 相關

- [API reference](./api-reference.md)
- [打包與 Node 解析](./packaging.md)
