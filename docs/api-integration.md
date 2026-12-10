# Rust API integration reference

The frontend calls the independent Axum API over HTTP/JSON. The API remains authoritative for account state, session validity, and authorization.

## Endpoint contract

| Functionality | Backend endpoint | Method | Authentication |
|---|---|---|---|
| Registration | `/api/v1/auth/register` | `POST` | Public; checks configured Origin when present. Creates a member account and issues a session. |
| Login | `/api/v1/auth/login` | `POST` | Public; checks configured Origin when present. Issues/rotates a session. |
| Logout | `/api/v1/auth/logout` | `POST` | Active session cookie and matching `X-CSRF-Token` header. |
| Current user / profile | `/api/v1/auth/me` | `GET` | Active session cookie. Returns `{ user, csrf_token }` so the client can re-hydrate state on load. |
| Update profile | `/api/v1/auth/me` | `PATCH` | Active session cookie and matching `X-CSRF-Token`; updates name/email. A changed email must be reverified. |
| Email verification confirmation | `/api/v1/auth/email-verification/confirm` | `POST` | Public; requires a valid, unexpired 32-character token in JSON. |
| Request/resend verification | `/api/v1/auth/email-verification/request` | `POST` | Active session cookie and matching `X-CSRF-Token`; sends to the current account email. |
| Change password | `/api/v1/auth/password/change` | `POST` | Active session cookie and matching `X-CSRF-Token`; verifies current password, rotates session, and revokes other sessions. |
| Password reset confirmation | `/api/v1/auth/password-reset/confirm` | `POST` | Public; requires an issued, unexpired 32-character token and a new password. |
| Request password reset | `/api/v1/auth/password-reset/request` | `POST` | Public; generic response avoids confirming whether an email is registered. Rate-limited. |
| List users | `/api/v1/admin/users?page=1&page_size=25` | `GET` | Active session with `users:read` permission. Returns a page of users and pagination metadata. |
| Get user | `/api/v1/admin/users/{user_id}` | `GET` | Active session with `users:read` permission. |
| Create user | `/api/v1/admin/users` | `POST` | Active session, matching `X-CSRF-Token`, and `users:write`; sends a password setup link. |
| Update user | `/api/v1/admin/users/{user_id}` | `PATCH` | Active session, matching `X-CSRF-Token`, and `users:write`; supports name, email, and role. |
| Activate/deactivate user | `/api/v1/admin/users/{user_id}/status` | `PATCH` | Active session, matching `X-CSRF-Token`, and `users:write`; JSON body is `{ "is_active": boolean }`. Deactivation revokes sessions and auth tokens; self-deactivation and deactivating the last active administrator are blocked. |
| Delete user | `/api/v1/admin/users/{user_id}` | `DELETE` | Active session, matching `X-CSRF-Token`, and `users:write`; cannot delete self or the last administrator. |
| Dashboard | `/api/v1/dashboard?budget_id=<uuid>` | `GET` | Active session cookie. Returns the selected budget, summary, category breakdown, recent transactions, active categories, and every available budget; `budget_id` defaults to the newest budget. |
| List budgets | `/api/v1/budgets` | `GET` | Active session cookie. |
| Create budget | `/api/v1/budgets` | `POST` | Active session cookie and matching `X-CSRF-Token`; budgets are named, any number is allowed, and names are unique per user. |
| Update budget | `/api/v1/budgets/{budget_id}` | `PATCH` | Active session cookie and matching `X-CSRF-Token`. |
| Delete budget | `/api/v1/budgets/{budget_id}` | `DELETE` | Active session cookie and matching `X-CSRF-Token`; blocked while the budget has transactions. |
| List categories | `/api/v1/categories` | `GET` | Active session cookie. |
| Create category | `/api/v1/categories` | `POST` | Active session cookie and matching `X-CSRF-Token`. |
| Update category | `/api/v1/categories/{category_id}` | `PATCH` | Active session cookie and matching `X-CSRF-Token`. |
| Delete category | `/api/v1/categories/{category_id}` | `DELETE` | Active session cookie and matching `X-CSRF-Token`; archives the category when transactions still reference it and deletes it otherwise. |
| List transactions | `/api/v1/transactions?page=1&page_size=20` | `GET` | Active session cookie. Returns one page plus pagination metadata. |
| Create transaction | `/api/v1/transactions` | `POST` | Active session cookie and matching `X-CSRF-Token`. |
| Get transaction | `/api/v1/transactions/{transaction_id}` | `GET` | Active session cookie. |
| Update transaction | `/api/v1/transactions/{transaction_id}` | `PATCH` | Active session cookie and matching `X-CSRF-Token`. |
| Delete transaction | `/api/v1/transactions/{transaction_id}` | `DELETE` | Active session cookie and matching `X-CSRF-Token`. |
| Form options | `/api/v1/transactions/form-options` | `GET` | Active session cookie. Returns selectable budgets, active categories, and saved merchants. |
| Item price history | `/api/v1/transactions/item-price-history?name=Eggs` | `GET` | Active session cookie. Returns the latest saved unit price per merchant for the item. |

Other routes in the backend include `GET /health`, `GET /api/v1/health`, `GET /ready`, and the protected example route `GET /api/v1/admin/ping`. The Maintenance > Users frontend is shown only for the API-provided `admin` role; the API still checks database-backed permissions on every admin request.

The origin middleware applies to all routes: if a request includes an `Origin` header, it must exactly match a configured CORS origin.

## Request and response behavior

- Success uses `{ "success": true, "message": "...", "data": ..., "meta": null }`.
- The admin user list accepts a 1-based `page` (default `1`) and `page_size` (default `25`, maximum `100`). Its `data` contains only that page; `meta` contains `page`, `page_size`, `total_items`, and `total_pages`.
- The transaction list uses the same `page`/`page_size` contract with a default page size of `20`. Its `meta` also carries `from` and `to` offsets for the "Showing X–Y of Z" summary.
- Money is exchanged as a decimal string (for example `"2500.00"`). The frontend never recomputes authoritative totals; the API derives the transaction amount from the submitted item rows when items are present.
- Budgets are named (no month field) and a user can keep any number of them. Transactions store the budget id and their own amount, so editing a budget never rewrites recorded spending.
- Item quantities must be whole numbers between 1 and 10,000; the API rejects fractional quantities under `items.N.quantity`.
- Currencies are restricted to a fixed allowlist shared with the frontend's currency dropdown.
- Dashboard utilization is a number (percentage) and the status is one of `normal`, `warning` (80% or more), or `exceeded` (over 100%).
- Errors use `{ "success": false, "message": "...", "errors": { "field": ["..."] } }`.
- Validation errors are keyed by request field (`description`, `amount`, `items.0.unit_price`, and so on). The frontend renders them inline next to the matching input and sets `aria-invalid`.
- Update requests only change the fields the client sends. An omitted `notes` keeps the stored value, while an explicitly empty `notes` clears it.
- Registration accepts only `name`, `email`, and `password`; login accepts only `email` and `password`. Unknown fields are rejected. Names are trimmed and validated to 1–100 characters, emails to 254 bytes, and passwords to 12–128 characters for registration/change/reset and 1–128 for login.
- The user DTO contains `id`, `name`, `email`, `role`, `is_active`, `email_verified`, and `created_at`. Publicly registered accounts are assigned `member` and are active by default. Inactive accounts cannot sign in or use existing sessions.
- The sidebar shows the API-provided name and its initials as a visual avatar. The API does not provide a separate avatar image.
- Sessions use an HttpOnly cookie: `api_session` outside production and `__Host-api_session` in production. It is SameSite=Lax, scoped to `/`, Secure in production, and expires after 30 minutes (the cookie's `Max-Age` and the server-side session row expire together, so closing the browser for half an hour signs the user out).
- Browser requests include credentials. Authenticated state-changing calls send the `csrf_token` returned by login, registration, password change, or `GET /auth/me` in `X-CSRF-Token`. The frontend keeps this CSRF value in memory only and re-hydrates it from `GET /auth/me` on load, so every tab works without persisting it in browser storage. It never reads or stores the HttpOnly session cookie.
- When the API returns `401` for an authenticated request, the frontend clears its in-memory session state and redirects to sign in. A `401` from the login or change-password forms means rejected credentials, not an expired session, and is handled locally.
- Configure the API's `CORS_ORIGINS` to the frontend origin. The development default is `http://localhost:5173`; production requires explicit HTTPS origins and a TLS-terminating reverse proxy.
- Outbound email uses SMTP STARTTLS on port `587`, or implicit TLS on port `465`. Configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`, and `SMTP_FROM_EMAIL` together on the API. The first configured CORS origin is the frontend base URL for reset and verification links. SMTP secrets belong in `.env` or the deployment secret manager, never source control.

## Admin bootstrap

Public registration only creates `member` accounts. Provision the initial administrator through a controlled database session; after that, administrators can manage roles in Maintenance > Users. The API prevents an administrator from deleting, deactivating, or demoting the last active admin and prevents self-deletion, self-deactivation, or changing one's own role.
