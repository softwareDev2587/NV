---
wave: 2
depends_on:
  - PLAN-A
files_modified:
  - app/pages/(dashboard)/maps/[id].vue (UPDATE)
requirements:
  - DETAIL-01
  - DETAIL-02
  - DETAIL-03
autonomous: true
---

## Goal

A commercial or admin user can blacklist a place directly from the place detail page. The blacklist button appears as a card below the commercial assignment section, calls the role-appropriate PUT endpoint via `useBlacklist`, and shows a success or error toast. The i18n strings from Plan A are used for all button/description text.

## Tasks

<task id="B1" title="Add blacklist card to place detail page" req="DETAIL-01,DETAIL-02,DETAIL-03">
Update `app/pages/(dashboard)/maps/[id].vue` to add a blacklist card section.

**Step 1: Add imports**

Add the `useBlacklist` import alongside the existing composable imports in the `<script setup>` block. Add it after the `useAuth` import line:

```ts
import { useBlacklist } from '~/modules/maps/ui/composables/useBlacklist'
```

**Step 2: Add composable destructuring**

After the existing `const { user, isAdmin, hasRole } = useAuth()` line, add:

```ts
const { addToBlacklist, loading: blacklistLoading } = useBlacklist()
```

Note: We destructure only `addToBlacklist` and rename `loading` to `blacklistLoading` to avoid collision with the page's existing loading refs (`loadingDetail`, `loadingAssignment`, `loadingCommercials`).

**Step 3: Add blacklist handler**

Add the `handleBlacklist` function after the existing `handleUnassign` function:

```ts
const handleBlacklist = async () => {
  const placeId = selectedPlace.value?.id
  if (!placeId) return
  const success = await addToBlacklist(placeId)
  if (success) {
    toast.add({
      title: t('mapsPage.blacklist.detail.addSuccess'),
      color: 'success'
    })
  }
}
```

**Step 4: Add toast ref**

Add `const toast = useToast()` after the `const router = useRouter()` line, since the page doesn't currently use `useToast()`:

```ts
const toast = useToast()
```

**Step 5: Add blacklist card to template**

In the template, add the blacklist card **after** the `PlaceSelectCommercialModal` component and **before** `PlaceBentoGrid`. Insert between these two existing lines:

After:

```vue
<PlaceSelectCommercialModal
  v-model="showCommercialModal"
  :commercials="commercials"
  :loading="loadingCommercials"
  @select="onCommercialSelected"
/>
```

Before:

```vue
<PlaceBentoGrid :photos="selectedPlace?.photos || []" />
```

Insert this blacklist card:

```vue
<UCard>
              <template #header>
                <div class="flex items-center gap-2">
                  <UIcon name="i-heroicons-no-symbol" class="size-5 text-error" />
                  <h3 class="text-lg font-semibold">{{ t('mapsPage.blacklist.detail.title') }}</h3>
                </div>
              </template>
              <div class="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <p class="text-sm text-gray-500">{{ t('mapsPage.blacklist.detail.description') }}</p>
                <UButton
                  :loading="blacklistLoading"
                  color="error"
                  variant="soft"
                  size="sm"
                  icon="i-heroicons-no-symbol"
                  @click="handleBlacklist"
                >
                  {{ t('mapsPage.blacklist.detail.addButton') }}
                </UButton>
              </div>
            </UCard>
```

Pattern notes:

- Card structure matches `PlaceCommercialAssignment.vue`: UCard with `#header` (icon + title) and body (description + action button)
- Uses `i-heroicons-no-symbol` icon consistently with the maps index nav button
- `color="error"` and `variant="soft"` for the button — matches the unassign/remove button pattern in PlaceCommercialAssignment
- `:loading="blacklistLoading"` uses the renamed loading ref to prevent button double-clicks
- `handleBlacklist` checks for `selectedPlace.value?.id` before calling — guards against race condition where detail hasn't loaded yet
- Error feedback is handled inside `useBlacklist.addToBlacklist` via `useErrorToast` — the page only needs to show success toast
- The `addToBlacklist` method returns `true/false` — success toast only shows on `true`
- `selectedPlace.id` is the Google Place ID string, same format expected by the PUT endpoint
  </task>

## Verification

```
CHECK: maps/[id].vue imports useBlacklist from the correct path
CHECK: maps/[id].vue destructures addToBlacklist and loading (renamed to blacklistLoading)
CHECK: maps/[id].vue has const toast = useToast() for success toast
CHECK: handleBlacklist checks selectedPlace.value?.id before calling addToBlacklist
CHECK: handleBlacklist shows success toast with mapsPage.blacklist.detail.addSuccess on true return
CHECK: Blacklist UCard appears after PlaceSelectCommercialModal and before PlaceBentoGrid in template
CHECK: UCard header has i-heroicons-no-symbol icon and mapsPage.blacklist.detail.title text
CHECK: UCard body has description text and UButton with error color, soft variant, sm size
CHECK: UButton has :loading="blacklistLoading" and @click="handleBlacklist"
CHECK: No collision between blacklistLoading and existing loading refs (loadingDetail, loadingAssignment, loadingCommercials)
CHECK: TypeScript compiles without errors (run: npx nuxi typecheck or npx vue-tsc --noEmit)
```

## must_haves

- useBlacklist imported and destructured with addToBlacklist + loading renamed to blacklistLoading
- useToast() added for success toast
- handleBlacklist function: guards on placeId, calls addToBlacklist, shows success toast on true
- Blacklist UCard positioned after PlaceSelectCommercialModal and before PlaceBentoGrid
- Card follows PlaceCommercialAssignment pattern: UCard with #header (icon + title) and body (description + button)
- Button uses color="error" variant="soft" with i-heroicons-no-symbol icon
- Error handling delegated to composable's useErrorToast (no duplicate error handling in page)
