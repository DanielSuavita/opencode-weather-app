# AGENTS.md

## Project state
- Greenfield Bun + TypeScript CLI weather app. Only entrypoint is `index.ts` (currently `console.log("Hello via Bun!")`); no features implemented yet.
- `README.md` is the product spec (in Spanish): interactive menu, default city, multiple saved cities, and a compiled executable. Follow its exact OpenMeteo two-call flow: geocoding (`geocoding-api.open-meteo.com/v1/search`) then forecast (`api.open-meteo.com/v1/forecast`).
- Keep user-facing CLI text (menu, prompts) in Spanish, matching the README menu.

## Commands
- Run app: `bun run index.ts`
- Typecheck: `bun run typecheck` (runs `bun check`, Bun 1.5's built-in multi-core typechecker using the nearest `tsconfig.json`; not `tsc`). Single file: `bun check index.ts`.
- No tests, linter, formatter, or build script are configured yet. Bun's built-in test runner is available via `bun test`.

## Toolchain constraints
- Bun project (`bun.lock`); use Bun, not npm/pnpm/yarn.
- `package.json` sets `"module": "index.ts"` — that root file is the entrypoint.
- `tsconfig.json` is strict with `noUncheckedIndexedAccess`, `verbatimModuleSyntax` (use `import type` for types), `allowImportingTsExtensions`, and `noEmit` (Bun executes TS directly; don't add a JS build output unless needed).
- TypeScript is a peer dependency; `bun check` is the source of truth for type errors.
