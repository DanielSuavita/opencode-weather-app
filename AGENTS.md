# AGENTS.md

## Project state
- Bun + TypeScript CLI weather app. Entrypoint is `src/index.ts`; source layout follows `conventions/file-system.md` (`actions/`, `presentation/`, `storage/`, `types/`, `api/`, `utils/`).
- `README.md` is the product spec (in Spanish): interactive menu, default city, multiple saved cities, and a compiled executable. Follow its exact OpenMeteo two-call flow: geocoding (`geocoding-api.open-meteo.com/v1/search`) then forecast (`api.open-meteo.com/v1/forecast`).
- Keep user-facing CLI text (menu, prompts) in Spanish, matching the README menu.

## Commands
- Run app: `bun run src/index.ts`
- Test: `bun test` (suite in `/tests`, uses `bun:test`; API calls are mocked via `tests/helpers/fetchMock.ts`, storage uses temp files). Watch: `bun run test:watch`; coverage: `bun run test:coverage`.
- Typecheck: `bun run typecheck` (runs `bun check`, Bun 1.5's built-in multi-core typechecker using the nearest `tsconfig.json`; not `tsc`). Single file: `bun check src/index.ts`.
- Build executable: `bun run build` (`dist/weather`). Runs `bun run test` first and aborts without compiling if any test fails. No linter or formatter is configured.

## Toolchain constraints
- Bun project (`bun.lock`); use Bun, not npm/pnpm/yarn.
- `package.json` sets `"module": "src/index.ts"` — that file is the entrypoint.
- `tsconfig.json` is strict with `noUncheckedIndexedAccess`, `verbatimModuleSyntax` (use `import type` for types), `allowImportingTsExtensions`, and `noEmit` (Bun executes TS directly; don't add a JS build output unless needed).
- TypeScript is a peer dependency; `bun check` is the source of truth for type errors.
