# NyV Frontend — Blacklist Feature

## What This Is

A blacklist feature for the NyV prospecting maps module that allows commercial users and administrators to block restaurants from appearing in search results. Commercials block places for themselves only; admins block places globally for all users. The feature integrates into the existing maps module with a dedicated table view and per-place actions.

## Core Value

Users can efficiently manage which restaurants they don't want to see, keeping their prospecting results clean and relevant.

## Requirements

### Validated

- ✓ Authentication with role-based access (admin, commercial) — existing
- ✓ Maps module with nearby place search and prospect listing — existing
- ✓ Place detail page with commercial assignment — existing
- ✓ Users module with table pattern (filters, pagination, actions) — existing
- ✓ Domain/Infra/UI architecture with composables and repositories — existing
- ✓ i18n support (Spanish) — existing
- ✓ Backend blacklist APIs deployed in development — existing

### Active

- [ ] Blacklist button on place detail page
- [ ] Commercial personal blacklist (add/remove, only affects self)
- [ ] Admin global blacklist (add/remove, affects all users)
- [ ] Blacklist table view with filters, pagination, and remove action
- [ ] Role-based blacklist view (commercial sees personal, admin sees global)
- [ ] Sub-menu button in maps header to access blacklist list
- [ ] Blacklisted places hidden from search results (backend handles filtering)

### Out of Scope

- Blacklist from the prospect card in search results — keep action in detail page only
- Admin viewing individual commercial blacklists — admin manages only global
- Bulk blacklist operations — one place at a time
- Blacklist history/audit log — not needed for v1

## Context

**Existing codebase:** Nuxt 4 + Vue 3 app with modular DDD architecture. Modules: auth, maps, users, ai. Each module has domain (types + builders), infra (repository + DTOs + API paths), and UI (components + composables) layers.

**Reference patterns:**

- UsersTable component: UTable with render-function columns, UInput search, USelect filters, UPagination
- useUsers composable: pagination state, debounced search, filter watchers, repository calls, error handling with useErrorToast
- usersRepository: factory function returning methods, uses $api plugin, DTO-to-domain mapping
- DashboardSubMenu: header component with title and right slot for action buttons

**Backend API endpoints (deployed in dev):**

- `GET /api/v1/prospecting-maps/places/blacklist` — list commercial's personal blacklist (paginated, filterable by name/type/address/rating)
- `GET /api/v1/prospecting-maps/places/blacklist/global` — list admin's global blacklist (same filters)
- `PUT /api/v1/prospecting-maps/place/{id}/blacklist` — add/remove place from commercial's blacklist (`{ assign: boolean }`)
- `PUT /api/v1/prospecting-maps/place/{id}/blacklist/global` — add/remove place from global blacklist (`{ assign: boolean }`, admin only)

**Response shape (both list endpoints):**

```json
{
  "pagination": { "total": number, "page": number, "limit": number },
  "items": [
    {
      "id": "string (Google Place ID)",
      "name": "string",
      "type": "string",
      "address": "string",
      "rating": number,
      "userRatingCount": number,
      "createdAt": "ISO date string"
    }
  ]
}
```

**PUT endpoints:** Return 204 No Content on success. Errors: 400 (validation), 403 (forbidden), 500 (Google Maps API error).

## Constraints

- **Tech stack**: Must use existing Nuxt 4 / Vue 3 / Nuxt UI / Tailwind stack
- **Architecture**: Must follow existing domain/infra/UI module pattern with composables and repositories
- **i18n**: All user-facing strings must use i18n (Spanish locale)
- **Backend**: APIs are already built — frontend must adapt to existing response shapes
- **Roles**: Only admin and commercial roles interact with blacklist; role detection via existing useAuth composable

## Key Decisions

| Decision                                          | Rationale                                                                            | Outcome   |
| ------------------------------------------------- | ------------------------------------------------------------------------------------ | --------- |
| Blacklist button on detail page only              | Keeps prospect cards clean, action requires intentional navigation                   | — Pending |
| Sub-menu button in maps header for blacklist list | Keeps feature contextual within maps module, avoids sidebar clutter                  | — Pending |
| Admin sees only global blacklist                  | Simplifies admin UX, matches business rule that admin manages only their own entries | — Pending |
| Follow UsersTable pattern for blacklist table     | Consistency across the app, proven pagination/filter/action patterns                 | — Pending |

---

_Last updated: 2026-02-25 after initialization_
