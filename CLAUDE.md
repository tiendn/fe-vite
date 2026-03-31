# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
pnpm dev              # Start development server (Vite HMR)
pnpm build            # TypeScript compile + Vite production build
pnpm preview          # Preview production build locally
pnpm lint             # ESLint
pnpm format           # Prettier formatting
pnpm format:check     # Check formatting without changes
pnpm test             # Vitest (run once)
pnpm test:watch       # Vitest watch mode
pnpm test:coverage    # Coverage report (v8)
pnpm test:ui          # Vitest with browser UI
```

Run a single test file:
```bash
pnpm test src/utils/__tests__/sum.test.ts
```

## Architecture

**Entry point:** `index.html` → `src/main.tsx` → `src/Provider.tsx` (wraps QueryProvider) → TanStack Router

**Routing:** File-based via TanStack Router. Add routes as files under `src/routes/`. The router auto-generates `src/routeTree.gen.ts` — do not edit it manually. Root layout is `src/routes/__root.tsx`.

**State management (two layers):**
- Server state: TanStack Query (React Query) via `src/provider/queryProvider.tsx`
- Client state: Zustand stores in `src/stores/`

**API layer:** `src/lib/api-client.ts` — typed wrapper around `ofetch`. All responses are validated with Zod schemas defined in `src/lib/validations/`. Schema organization: `api.ts` for response shapes, `domain.ts` for business entities, `common.ts` for shared primitives.

**UI components:** shadcn/ui components live in `src/components/ui/`. Style is "new-york" with neutral base color. Add new shadcn components via `pnpx shadcn@latest add <component>`.

**Path alias:** `@/` resolves to `src/` throughout the codebase.

**Deployment target:** Cloudflare Pages (Node.js 18+).

## Testing

Tests use Vitest + Testing Library. Setup file: `src/test/setup.ts` (configures jest-dom matchers). Tests co-locate with source or live in `__tests__/` subdirectories.
