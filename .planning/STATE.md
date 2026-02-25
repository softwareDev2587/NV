# Project State: NyV Blacklist Feature

*Last updated: 2026-02-25T14:56:00Z*

---

## Project Reference

**Core value:** Users can efficiently manage which restaurants they don't want to see, keeping their prospecting results clean and relevant.

**Current focus:** Phase 2 — Blacklist UI

---

## Current Position

**Phase:** 2 — Blacklist UI (executing)
**Plan:** 02-A complete, 02-B next
**Status:** Executing
**Progress:** [########--] 75% (Phase 1 complete, Phase 2 Plan A complete)

---

## Performance Metrics

| Metric | Value |
|--------|-------|
| Phases total | 2 |
| Phases complete | 1 |
| Plans complete | 3 |
| Requirements mapped | 24/24 |

### Execution History

| Phase | Plan | Duration | Tasks | Files |
|-------|------|----------|-------|-------|
| 01-data-layer | 01-A | 3 min | 5/5 | 9 |
| 01-data-layer | 01-B | 3 min | 4/4 | 1 |
| 02-blacklist-ui | 02-A | 2 min | 4/4 | 4 |

---

## Accumulated Context

### Key Decisions

| Decision | Rationale |
|----------|-----------|
| 2 phases (Data Layer + Blacklist UI) | Quick depth; INFRA+COMP are invisible until UI lands, natural boundary |
| Composable handles role routing | Keeps TABLE and DETAIL components role-agnostic |
| Follow UsersTable pattern | Consistency with existing users module |
| blacklistRepository as separate factory (not merged into mapsRepository) | Single-responsibility; blacklist concerns isolated from map/place concerns |
| Function values in Object.freeze for dynamic API paths | Matches usersApiPaths.ts pattern for changePassword; TypeScript handles it fine |
| No role middleware on blacklist page | Composable handles role-based API routing internally |
| typeOptions only has "all types" reset | Backend types are freeform strings; more options in v2 if types API exists |
| Mobile toggle buttons get md:hidden individually | Keeps blacklist nav button always visible on all screen sizes |

### Architecture Notes

- Module path: `modules/maps/` (blacklist lives inside maps module)
- Repository pattern: factory function, uses `$api` plugin, DTO-to-domain mapping
- Composable pattern: pagination state, debounced search (300ms), filter watchers, error handling with `useErrorToast`
- Role detection: `useAuth` composable (already exists)
- API base: `/api/v1/prospecting-maps/places/blacklist`
- BlacklistRepository exports: `getBlacklist`, `getGlobalBlacklist`, `assignToBlacklist`, `assignToGlobalBlacklist`

### Active Blockers

None.

### Open Todos

None.

---

## Session Continuity

**Last session:** 2026-02-25T14:56:00Z
**Stopped at:** Completed 02-A-PLAN.md (Blacklist Table View + Navigation + i18n)
**Next action:** Execute 02-B-PLAN.md (Place Detail Integration)
