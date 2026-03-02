---
phase: 01-data-layer
plan: 01-B
subsystem: maps
tags: [composable, blacklist, role-based, vue, nuxt]
dependency_graph:
  requires:
    - 01-A (blacklistRepository, BlacklistPlace domain type)
  provides:
    - useBlacklist composable (consumed by Phase 2 UI)
  affects:
    - app/modules/maps/ui/composables/useBlacklist.ts
tech_stack:
  added: []
  patterns:
    - 'Debounced search watcher (300ms) matching useUsers.ts pattern'
    - 'Role-based API routing via isAdmin from useAuth()'
    - 'Boolean return from mutation methods for caller signaling'
key_files:
  created:
    - app/modules/maps/ui/composables/useBlacklist.ts
  modified: []
decisions:
  - 'toast/t unused at runtime (reserved for Phase 2 i18n keys) - kept in composable for forward compatibility'
  - 'addToBlacklist does NOT refetch list (called from place detail, not table)'
  - 'removeFromBlacklist refetches list so removed item disappears from table immediately'
metrics:
  duration: '3 min'
  completed: '2026-02-25'
  tasks_completed: 4
  files_created: 1
  files_modified: 0
requirements:
  - COMP-01
  - COMP-02
  - COMP-03
  - COMP-04
  - COMP-05
  - COMP-06
---

# Phase 1 Plan B: useBlacklist Composable Summary

**One-liner:** Vue composable with role-based blacklist API routing (commercial/admin), debounced name search (300ms), filter watchers, and boolean-returning addToBlacklist/removeFromBlacklist mutations.

---

## What Was Built

The `useBlacklist` composable at `app/modules/maps/ui/composables/useBlacklist.ts` provides all state, filter controls, and mutation methods needed by the Phase 2 blacklist UI. It is the only new file created in this plan.

### Exports

| Export                | Type                                 | Requirement |
| --------------------- | ------------------------------------ | ----------- |
| `items`               | `ref<BlacklistPlace[]>`              | COMP-01     |
| `total`               | `ref<number>`                        | COMP-01     |
| `page`                | `ref<number>`                        | COMP-01     |
| `limit`               | `ref<number>`                        | COMP-01     |
| `loading`             | `ref<boolean>`                       | COMP-01     |
| `q`                   | `ref<string>`                        | COMP-03     |
| `typeFilter`          | `ref<string>`                        | COMP-05     |
| `addressFilter`       | `ref<string>`                        | COMP-05     |
| `orderFilter`         | `ref<'ASC' \| 'DESC'>`               | COMP-04     |
| `fetchBlacklist`      | `async () => void`                   | COMP-02     |
| `addToBlacklist`      | `async (placeId: string) => boolean` | COMP-06     |
| `removeFromBlacklist` | `async (placeId: string) => boolean` | COMP-06     |

---

## Tasks Completed

| Task | Description                                                              | Commit  |
| ---- | ------------------------------------------------------------------------ | ------- |
| B1   | Create useBlacklist with state and role-based fetchBlacklist             | 62101d7 |
| B2   | Add debounced name search watcher (300ms)                                | 1bd6db9 |
| B3   | Add immediate filter watchers for typeFilter, addressFilter, orderFilter | 49df328 |
| B4   | Add addToBlacklist and removeFromBlacklist mutation methods              | 1cbaba6 |

---

## Verification Results

- useBlacklist exports items (ref<BlacklistPlace[]>), total, page, limit, loading refs: PASS
- useBlacklist exports q, typeFilter, addressFilter, orderFilter filter refs: PASS
- useBlacklist exports fetchBlacklist, addToBlacklist, removeFromBlacklist methods: PASS
- fetchBlacklist calls repository.getGlobalBlacklist when isAdmin is true: PASS
- fetchBlacklist calls repository.getBlacklist when isAdmin is false: PASS
- fetchBlacklist passes name, type, address, order, orderBy:'rating' as query params: PASS
- watch(q) debounces at 300ms, resets page to 1, then calls fetchBlacklist: PASS
- watch([typeFilter, addressFilter, orderFilter]) resets page to 1 and calls fetchBlacklist: PASS
- addToBlacklist(placeId) calls assignToGlobalBlacklist when admin, assignToBlacklist when commercial: PASS
- removeFromBlacklist(placeId) calls with assign:false, then refetches the list: PASS
- Both mutation methods return boolean (true on success, false on error): PASS
- Error handling uses useErrorToast with FetchError<Error> pattern: PASS
- TypeScript typecheck: Pre-existing errors only in unrelated files (authRepository.ts, usersRepository.ts); useBlacklist.ts itself is error-free.

---

## Deviations from Plan

None - plan executed exactly as written. The composable structure, patterns, and naming match the plan specification precisely.

---

## Notes for Phase 2

- `toast` and `t` are initialized in the composable but not used yet. They are reserved for Phase 2 when I18N-01 keys are defined, at which point `addToBlacklist`/`removeFromBlacklist` consumers can add success feedback.
- The composable does NOT auto-fetch on mount (matches `useUsers` pattern, avoids SSR issues). Phase 2 consumers must call `fetchBlacklist()` explicitly, e.g., in `onMounted`.

---

## Self-Check

- FOUND: app/modules/maps/ui/composables/useBlacklist.ts
- FOUND: commit 62101d7 (B1)
- FOUND: commit 1bd6db9 (B2)
- FOUND: commit 49df328 (B3)
- FOUND: commit 1cbaba6 (B4)

## Self-Check: PASSED
