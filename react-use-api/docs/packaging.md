# 打包輸出與 Node 解析（ESM / CJS）

## 問題

1.3.0 以前的 `package.json`：

```json
"type": "module",
"main": "./lib/index.cjs.js"
```

在 Node 直接 `require` 或 SSR 會失敗：

```
ReferenceError: exports is not defined in ES module scope
This file is being treated as an ES module because it has a '.js' file extension
and ... contains "type": "module".
```

ESM `import` 則會拿到 `SyntaxError: does not provide an export named 'LoadingState'`。

## 原因

- `"type": "module"` 讓 **所有 `.js`** 都按 ESM 解析，`.cjs.js` 也一樣；Node 不認得檔名裡的 `cjs`。
- 沒有 `exports` map 時，Node 的 `require` 與 `import` 都只看 `main`，`module` 欄位是 bundler 專用（Vite/webpack 會用，所以 demo 一直正常）。

## 修正

1. CJS 產物改用 `.cjs` 副檔名（`vite.config.ts`）：

```ts
fileName: format => (format === 'cjs' ? 'index.cjs' : `index.${format}.js`)
```

2. `package.json` 加上 `exports`，讓 Node 依載入方式挑檔：

```json
"main": "./lib/index.cjs",
"module": "./lib/index.es.js",
"types": "./lib/index.d.ts",
"exports": {
  ".": {
    "types": "./lib/index.d.ts",
    "import": "./lib/index.es.js",
    "require": "./lib/index.cjs"
  },
  "./package.json": "./package.json"
}
```

3. 檔名變了要清掉舊產物（Vite 的 `emptyOutDir` 會處理，但已 commit 的 `lib/index.cjs.js` 要用 `git rm`）。

## 驗證（React 18 / Node 22）

在 `%TEMP%` 建 React 18 專案，安裝 `bun pm pack` 產出的 tarball：

| 檢查 | 結果 |
| --- | --- |
| `npm install <tarball>` | 無 ERESOLVE |
| `require('@asxasdfghjkl/react-use-api')` + `renderToString` | 印出 `NotInit|null|function` |
| ESM `import { useApi, ... }` + `renderToString` | 同上 |
| `tsc --noEmit`（`@types/react@18`） | 通過 |

## 注意

- 只要 `.js` 是 ESM 產物、`.cjs` 是 CJS 產物，`"type": "module"` 可以保留。
- 之後再加新格式（例如 `.mjs`）要同步更新 `exports` 與 `files`，否則會出現「本機可用、發佈後 404」。
