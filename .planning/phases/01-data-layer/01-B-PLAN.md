---
wave: 2
depends_on:
  - PLAN-A
files_modified:
  - app/modules/maps/ui/composables/useBlacklist.ts (CREATE)
requirements:
  - COMP-01
  - COMP-02
  - COMP-03
  - COMP-04
  - COMP-05
  - COMP-06
autonomous: true
---

## Goal

The `useBlacklist` composable is complete and exposes all state, filter controls, and mutation methods needed by the Phase 2 UI. It automatically routes API calls to the correct endpoint based on user role (commercial vs admin), supports debounced name search, type/address/order filters, and exposes `addToBlacklist`/`removeFromBlacklist` mutation methods.

## Tasks

<task id="B1" title="Create useBlacklist composable with state and role-based fetching" req="COMP-01,COMP-02">
Create `app/modules/maps/ui/composables/useBlacklist.ts` with the following structure:

```ts
import type { BlacklistPlace } from '../../domain/BlacklistPlace'
import { blacklistRepository } from '../../infra/blacklistRepository'
import type { FetchError } from 'ofetch'
import type { Error } from '~/modules/shared/infra/Error'

export const useBlacklist = () => {
  const repository = blacklistRepository()
  const { isAdmin } = useAuth()
  const { showError } = useErrorToast()
  const toast = useToast()
  const { t } = useI18n()

  // State (COMP-01)
  const items = ref<BlacklistPlace[]>([])
  const total = ref(0)
  const page = ref(1)
  const limit = ref(10)
  const loading = ref(false)

  // Filters (COMP-03, COMP-04, COMP-05)
  const q = ref('')
  const typeFilter = ref('')
  const addressFilter = ref('')
  const orderFilter = ref<'ASC' | 'DESC'>('DESC')

  // Role-based fetch (COMP-02)
  const fetchBlacklist = async () => {
    loading.value = true
    try {
      const query = {
        page: page.value,
        limit: limit.value,
        name: q.value || undefined,
        type: typeFilter.value || undefined,
        address: addressFilter.value || undefined,
        order: orderFilter.value,
        orderBy: 'rating'
      }

      const response = isAdmin.value
        ? await repository.getGlobalBlacklist(query)
        : await repository.getBlacklist(query)

      items.value = response.items
      total.value = response.pagination.total
      page.value = response.pagination.page
      limit.value = response.pagination.limit
    } catch (err) {
      const error = err as FetchError<Error>
      showError(error.data?.errorCode || '')
    } finally {
      loading.value = false
    }
  }

  // ... (mutations and watchers added in subsequent tasks)

  return {
    items,
    total,
    page,
    limit,
    loading,
    q,
    typeFilter,
    addressFilter,
    orderFilter,
    fetchBlacklist
  }
}
```

Pattern notes:

- State shape mirrors `useUsers.ts`: items array, total, page, limit, loading
- `fetchBlacklist` branches on `isAdmin` computed from `useAuth()` — commercial calls `getBlacklist`, admin calls `getGlobalBlacklist`
- Query builds from reactive refs, converting empty strings to `undefined` to avoid sending empty query params
- `orderBy` is always `'rating'` per COMP-04 — the composable exposes `orderFilter` (ASC/DESC) for the direction only
- Error handling uses `useErrorToast` matching `useUsers.ts` pattern exactly
- Does NOT auto-fetch on mount — exposes `fetchBlacklist` for consumer to call (matches `useUsers` pattern, avoids SSR issues)
  </task>

<task id="B2" title="Add debounced search watcher for name filter" req="COMP-03">
Add the debounced name search watcher inside `useBlacklist`, placed after the `fetchBlacklist` function definition but before the `return` statement:

```ts
// Debounced search by name (COMP-03) — 300ms, matching useUsers pattern
let searchTimeout: NodeJS.Timeout
watch(q, () => {
  clearTimeout(searchTimeout)
  searchTimeout = setTimeout(() => {
    page.value = 1
    fetchBlacklist()
  }, 300)
})
```

Key details:

- Exactly matches the `useUsers.ts` debounce pattern: `let` timeout variable, `clearTimeout` + `setTimeout` in watcher
- 300ms delay as specified in COMP-03
- Resets `page` to 1 before fetching (user expects results from page 1 when search changes)
- Uses `watch(q, ...)` — not `watchEffect` — to only react to explicit `q` changes
  </task>

<task id="B3" title="Add immediate watchers for type, address, and order filters" req="COMP-04,COMP-05">
Add the filter watcher inside `useBlacklist`, placed after the debounced search watcher:

```ts
// Immediate filter watchers (COMP-04, COMP-05)
watch([typeFilter, addressFilter, orderFilter], () => {
  page.value = 1
  fetchBlacklist()
})
```

Key details:

- Matches `useUsers.ts` pattern: `watch([roleFilter, statusFilter], ...)` — array of refs, immediate callback
- No debounce — filter selects change discretely (dropdown selections), not continuously
- Resets `page` to 1 before fetching
- `typeFilter` covers COMP-05 (filter by type)
- `addressFilter` covers COMP-05 (filter by address)
- `orderFilter` covers COMP-04 (sort by rating ASC/DESC)
  </task>

<task id="B4" title="Add addToBlacklist and removeFromBlacklist mutation methods" req="COMP-06">
Add the mutation methods inside `useBlacklist`, placed after the watchers but before the `return` statement. Also update the return statement to include them:

```ts
// Mutation methods (COMP-06)
const addToBlacklist = async (placeId: string) => {
  loading.value = true
  try {
    if (isAdmin.value) {
      await repository.assignToGlobalBlacklist(placeId, true)
    } else {
      await repository.assignToBlacklist(placeId, true)
    }
    return true
  } catch (err) {
    const error = err as FetchError<Error>
    showError(error.data?.errorCode || '')
    return false
  } finally {
    loading.value = false
  }
}

const removeFromBlacklist = async (placeId: string) => {
  loading.value = true
  try {
    if (isAdmin.value) {
      await repository.assignToGlobalBlacklist(placeId, false)
    } else {
      await repository.assignToBlacklist(placeId, false)
    }
    await fetchBlacklist()
    return true
  } catch (err) {
    const error = err as FetchError<Error>
    showError(error.data?.errorCode || '')
    return false
  } finally {
    loading.value = false
  }
}
```

And the final return statement should be:

```ts
return {
  items,
  total,
  page,
  limit,
  loading,
  q,
  typeFilter,
  addressFilter,
  orderFilter,
  fetchBlacklist,
  addToBlacklist,
  removeFromBlacklist
}
```

Key details:

- Both methods return `boolean` for success signaling — matches `createUser`, `updateUser` pattern in `useUsers.ts`
- `addToBlacklist` calls `assign: true`, `removeFromBlacklist` calls `assign: false`
- Both branch on `isAdmin` to call the correct repository method (commercial = personal, admin = global)
- `removeFromBlacklist` refetches the list after success (user expects the removed item to disappear from the table)
- `addToBlacklist` does NOT refetch — it will be called from the place detail page (Phase 2), not the table
- Error handling uses the same `useErrorToast` pattern
- Toast success feedback is intentionally omitted here — it will be added in Phase 2 (I18N-01) when the i18n keys are defined. The `return true` signal allows the Phase 2 consumer to show its own toast.
  </task>

## Verification

```
CHECK: useBlacklist exports items (ref<BlacklistPlace[]>), total, page, limit, loading refs
CHECK: useBlacklist exports q, typeFilter, addressFilter, orderFilter filter refs
CHECK: useBlacklist exports fetchBlacklist, addToBlacklist, removeFromBlacklist methods
CHECK: fetchBlacklist calls repository.getGlobalBlacklist when isAdmin is true
CHECK: fetchBlacklist calls repository.getBlacklist when isAdmin is false
CHECK: fetchBlacklist passes name, type, address, order, orderBy:'rating' as query params
CHECK: watch(q) debounces at 300ms, resets page to 1, then calls fetchBlacklist
CHECK: watch([typeFilter, addressFilter, orderFilter]) immediately resets page to 1 and calls fetchBlacklist
CHECK: addToBlacklist(placeId) calls assignToGlobalBlacklist when admin, assignToBlacklist when commercial
CHECK: removeFromBlacklist(placeId) calls with assign:false, then refetches the list
CHECK: Both mutation methods return boolean (true on success, false on error)
CHECK: Error handling uses useErrorToast with FetchError<Error> pattern
CHECK: TypeScript compiles without errors (run: npx nuxi typecheck or npx vue-tsc --noEmit)
```

## must_haves

- useBlacklist composable with items, total, page, limit, loading reactive state
- Role-based API routing: isAdmin -> getGlobalBlacklist, otherwise -> getBlacklist
- Debounced name search (q ref) with 300ms delay, resets page to 1
- Immediate watchers for typeFilter, addressFilter, orderFilter that reset page and refetch
- orderFilter maps to { order: value, orderBy: 'rating' } in the query
- addToBlacklist(placeId) sends PUT with assign:true to role-correct endpoint, returns boolean
- removeFromBlacklist(placeId) sends PUT with assign:false to role-correct endpoint, refetches list, returns boolean
- Error handling via useErrorToast matching useUsers.ts pattern
