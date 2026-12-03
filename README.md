# react-api-hook-proj

Bun workspace for [`@asxasdfghjkl/react-use-api`](react-use-api), a typed React hook around Axios with response caching, in-flight request deduplication, retry, debounce and Suspense support.

## Packages

| Directory | Description |
| --- | --- |
| [`react-use-api`](react-use-api) | The published library. |
| [`demo`](demo) | Vite playground that consumes the library via `workspace:*`. |

## Documentation

- **[Library README — usage, features, recipes](react-use-api/readme.md)**
- [API reference](react-use-api/docs/api-reference.md)
- [Module structure](react-use-api/docs/architecture.md)
- [Packaging notes](react-use-api/docs/packaging.md)
- [Changelog](CHANGELOG.md)
- [Bun / TypeScript 7 toolchain migration](docs/setup/bun-toolchain-migration.md)

## Development

```bash
bun install
bun run dev     # start the demo playground
bun run build   # build the library, then the demo
```

## License

MIT © asxasdfghjkl
