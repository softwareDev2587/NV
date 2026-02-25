# Project State: NyV Blacklist Feature

*Last updated: 2026-02-25*

---

## Project Reference

**Core value:** Users can efficiently manage which restaurants they don't want to see, keeping their prospecting results clean and relevant.

**Current focus:** Phase 1 — Data Layer

---

## Current Position

**Phase:** 1 — Data Layer
**Plan:** 01-A complete (01-B next)
**Status:** In progress
**Progress:** [#####-----] 50%

---

## Performance Metrics

| Metric | Value |
|--------|-------|
| Phases total | 2 |
| Phases complete | 0 |
| Plans complete | 1 |
| Requirements mapped | 24/24 |

### Execution History

| Phase | Plan | Duration | Tasks | Files |
|-------|------|----------|-------|-------|
| 01-data-layer | 01-A | 3 min | 5/5 | 9 |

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

**Last session:** 2026-02-25T14:13:50Z
**Stopped at:** Completed 01-data-layer 01-A-PLAN.md
**Next action:** Execute plan 01-B (blacklist composable).
