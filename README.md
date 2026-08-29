# expense-app-frontend

Web UI for the personal finance app — React + TypeScript + Vite + Tailwind +
shadcn/ui-style components + TanStack Query + React Hook Form/Zod + Recharts.
Talks to `expense-app-backend`'s API, authenticated through Supabase.

## Setup

```bash
cp .env.example .env
# fill in VITE_API_URL, VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY

npm install
npm run dev
```

## Scripts

| Command | What |
|---|---|
| `npm run dev` | dev server |
| `npm run build` | typecheck + production build |
| `npm run preview` | preview the production build |
| `npm run lint` / `npm run lint:fix` | ESLint |
| `npm run format` / `npm run format:check` | Prettier |
| `npm run typecheck` | `tsc -b --noEmit` |
| `npm test` | Vitest |

## Structure

```
src/
  auth/         Supabase session context + ProtectedRoute
  components/
    ui/         hand-rolled shadcn/ui-style primitives (Radix + cva + tailwind-merge)
    shared/     loading/empty/error states, confirm dialog — used on every screen
    accounts/ transactions/ categories/ credit-cards/ loans/ dashboard/
                domain-specific forms and view components
    layout/     AppShell (sidebar/header navigation)
  hooks/        one file per domain — TanStack Query wraps the API client; components never fetch directly
  lib/          api-client (the only place fetch is called), money formatting, query-client, supabase client, env validation
  pages/        route-level components, wired in App.tsx
  types/api.ts  TypeScript shapes mirroring the API's JSON responses (see expense-app-backend/docs/api.md)
```

Money is always a decimal-minor-units string over the wire — see
`src/lib/money.ts` and `expense-app-backend/docs/financial-rules.md` for the
full convention (this app never does financial math client-side; the server
is always authoritative).
