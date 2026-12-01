# Bun / TypeScript 7 工具鏈遷移

## 背景

專案原本 `bun install` 直接失敗，且 CI 與本機指令混用 Yarn。改為完全使用 Bun，並把建置鏈升級到 TypeScript 7 + Vite 8。

## 安裝失敗的兩個獨立原因

### 1. workspace 路徑拼錯（最先擋住）

```
error: Workspace not found "react-ues-api"
```

根 `package.json` 的 `workspaces.packages` 寫成 `react-ues-api`，實際目錄為 `react-use-api`。Bun 讀到不存在的 workspace 會直接中止，不會繼續解析。

### 2. `link:` 是 Yarn 1 語法，Bun 不支援相對路徑

```
error: Package "@asxasdfghjkl/react-use-api" is not linked
error: @asxasdfghjkl/react-use-api@link:../react-use-api failed to resolve
```

`demo/package.json` 原本用 `"link:../react-use-api"`。Bun 的 `link:` 只指向 `bun link` 註冊的全域連結，不是資料夾路徑。
修正：改為 `"workspace:*"`（Bun 原生；Yarn 1 不支援此協議，因此不可再回頭用 `yarn install`）。

驗證方式：在 `%TEMP%` 複製 manifest 後 `bun install --lockfile-only`，可重現上述兩個錯誤且不污染 repo。

## TypeScript 7 相關修正

| 問題 | 修正 |
|---|---|
| `error TS5108: Option 'esModuleInterop=false' has been removed` | 移除 `esModuleInterop`（`allowSyntheticDefaultImports: true` 已足夠） |
| `error TS5108: Option 'moduleResolution=node10' has been removed` | `"moduleResolution": "Bundler"` |
| `TS2591: Cannot find name 'process'`（`src/useApi.ts`） | `tsconfig.json` 加 `"types": ["node"]` |
| `TS2554: Expected 1 arguments, but got 0`（`React.useRef<number>()`） | React 19 型別要求初始值：`React.useRef<number \| undefined>(undefined)` |
| `[unplugin-dts] The installed "typescript" package does not provide the JavaScript Compiler API` | TypeScript 7 不再附 JS Compiler API，加 devDependency `@typescript/typescript6` 作為 fallback |
| `error TS6046: Argument for '--moduleResolution' ...`（demo） | demo 的 `typescript` 從 4.6.4 升到 ^7.0.2，並同步 tsconfig |
| `@types/node/ffi.d.ts` 大量語法錯誤（demo） | demo 殘留舊 `demo/node_modules`（yarn 時代的 typescript 4.9.5）未被 Bun 清除，刪除後重裝 |

## 其他調整

- 根 `package.json` 加 `"packageManager": "bun@1.4.2"` 與 `build` / `dev` script，CI 只要 `bun install && bun run build`。
- `react-use-api` 的 `build` script：`yarn test:bundle` → `bun run test:bundle`。
- `vite.config.ts`：`__dirname` → `import.meta.dirname`（Vite 8 native config loader 警告）。
- 移除 `yarn.lock`、`react-use-api/yarn.lock`、`react-use-api/yarn-error.log`；改提交 `bun.lock`。
- demo 升到 React 19 / Vite 8 / plugin-react 6，消除 `react@18` 與 peer `>=19` 的衝突警告。

## 驗證指令

```bash
bun install --frozen-lockfile
bun run build   # react-use-api (tsc + vite + bundle check) 與 demo 皆通過
```
