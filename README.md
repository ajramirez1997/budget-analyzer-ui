# Emerald UI · Budget Analyzer

A standalone React + TypeScript frontend for the Budget Analyzer. It talks to an independent Rust/Axum REST API over HTTP/JSON. UI rendering and authentication are frontend-owned; this project does not use Inertia.js or require a backend-rendered page.

The screens and component markup are a port of the original Laravel + Inertia application, so the two products look and behave the same while being deployed separately.

## Frontend application

- Vite + React + TypeScript, with Tailwind CSS v4 through its Vite plugin.
- shadcn/ui initialized with the official CLI, the Radix Nova preset, CSS variables, and `src/components/ui`.
- Lucide React is the icon library. Use 16px icons for compact controls, 18–20px for standard actions, and a consistent `strokeWidth={1.8}`.
- Geist Variable is the application font.
- Semantic CSS variables in `src/index.css` map to Tailwind utilities such as `bg-background`, `text-foreground`, `bg-primary`, and `border-border`.
- `ThemeProvider` persists `light`, `dark`, or `system` in local storage and follows OS preference changes while in system mode.
- React Router, TanStack Query, React Hook Form, and Zod provide routing, server state, and form validation.
- Authentication uses the Rust API's HttpOnly cookie session and CSRF header. The API contract and unsupported flows are documented in [docs/api-integration.md](./docs/api-integration.md).

## Implemented application features

Phase 1 of the Budget Analyzer:

- Registration, login, logout, email verification, and password reset use the Rust API.
- **Dashboard** — monthly income, spending budget, total expenses, and remaining budget cards, a utilization bar with normal/warning/exceeded states, a category breakdown, the eight most recent transactions, and month navigation across the available months. Budgets are created and edited from the same screen.
- **Categories** — the twelve seeded default categories plus custom ones. Names, colors, and Lucide icon names are editable; a category that is still used by expenses is archived instead of deleted.
- **Transactions** — list layout with expandable rows, inline item details, page-number pagination, and confirmed deletion.
- **Expense form** — budget and category selection, merchant suggestions, purchase date, payment method, notes, and an inline item editor with quantity, unit price, line totals, and the latest saved unit price per merchant.
- Maintenance > Users provides a paginated directory, separate create/edit pages, and confirmed delete, activate, and deactivate actions. The API remains authoritative for permissions and account status.
- User status, session behavior, request/response shapes, and required backend configuration are detailed in [docs/api-integration.md](./docs/api-integration.md).

## Run locally

```sh
npm install
cp .env.example .env
npm run dev
```

Set `VITE_API_BASE_URL` in `.env` to the Rust API base URL (the example uses `http://localhost:3000/api/v1`). Run the API separately and configure its `CORS_ORIGINS` to match the frontend's exact origin (Vite defaults to `http://localhost:5173`).

Verify changes with `npm run build` and `npm run lint`.

## Add shadcn components

Use the official CLI when a feature needs a component. For example:

```sh
npx shadcn@latest add input label
```

The project configuration is in `components.json`. Keep generated components in `src/components/ui`; put app-specific compositions in `src/components/shared` or a relevant `src/features` directory. Do not copy shadcn components into a second UI library.

## Design tokens and themes

Light and dark semantic values are centralized in `src/index.css`. Keep application components on semantic Tailwind utilities rather than repeating hex values. Use the `primary-hover`, `primary-active`, `soft-accent`, and `surface-elevated` tokens where their meaning fits.

`useTheme()` from `src/app/theme-provider.tsx` provides the selected preference (`light`, `dark`, or `system`), its resolved appearance, and `setTheme()`. Wrap the application in `ThemeProvider` as shown in `src/main.tsx`.

## Planned application structure

```text
src/
├── app/                 # App entry and providers
├── components/
│   ├── ui/              # shadcn/ui generated components
│   ├── shared/          # reusable app-level compositions
│   └── forms/           # shared form patterns
├── features/            # business-specific features
├── hooks/               # reusable hooks
├── layouts/             # guest and authenticated layouts
├── lib/                 # utilities and API client
├── styles/              # additional global styles, if needed
└── types/               # shared application types
```

Application code is grouped in `src/features`, shared layouts in `src/layouts`, and API handling in `src/lib/api`.
