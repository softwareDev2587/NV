# Testing Patterns

**Analysis Date:** 2026-02-18

## Test Framework

**Current State:** No test framework detected

**Observations:**

- No test files found in codebase (no `.test.ts`, `.spec.ts` files)
- No test configuration files (`jest.config.`, `vitest.config.`, etc.)
- No testing dependencies in `package.json` (no jest, vitest, mocha, etc.)

**Recommendation:** Consider implementing a test strategy. Vue 3 + Nuxt projects typically use:

- **Vitest** for unit/component tests (recommended for modern Vue 3)
- **Vue Test Utils** for component testing
- **Cypress** or **Playwright** for E2E testing

## Run Commands

**Current Status:** Not applicable - no testing framework configured

**When configured, suggested commands:**

```bash
npm run test              # Run all tests
npm run test:watch       # Watch mode
npm run test:coverage    # Coverage report
npm run test:ui          # UI test runner (if Vitest)
```

## Test File Organization

**Current Structure:** No tests exist

**When implementing, recommended pattern:**

- **Location:** Co-located with source files
- **Naming:** Match source file with `.test.ts` or `.spec.ts` suffix
  - `useMaps.ts` → `useMaps.test.ts`
  - `PlaceInfoSummary.vue` → `PlaceInfoSummary.test.ts`
  - `mapsRepository.ts` → `mapsRepository.test.ts`

**Directory Structure:**

```
app/modules/maps/
├── domain/
│   ├── PlaceDetail.ts
│   └── PlaceDetail.test.ts
├── infra/
│   ├── mapsRepository.ts
│   └── mapsRepository.test.ts
└── ui/
    ├── composables/
    │   ├── useMaps.ts
    │   └── useMaps.test.ts
    └── components/
        ├── MapsView.vue
        └── MapsView.test.ts
```

## Test Structure

**Recommended Pattern for Vue Components:**

```typescript
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import PlaceInfoSummary from './PlaceInfoSummary.vue'

describe('PlaceInfoSummary', () => {
  it('displays place information', () => {
    // test implementation
  })
})
```

**Recommended Pattern for Composables:**

```typescript
import { describe, it, expect } from 'vitest'
import { useSetup } from '@nuxtjs/test-utils'
import { useMaps } from './useMaps'

describe('useMaps', () => {
  it('initializes with correct values', () => {
    const { useMaps: composable } = useSetup(() => useMaps())
    expect(composable.prospects.value).toEqual([])
  })
})
```

## Mocking

**Framework:** Not yet implemented

**When implementing, use Vitest's built-in mocking:**

```typescript
import { vi } from 'vitest'

// Mock fetch/API
vi.mock('~/modules/maps/infra/mapsRepository', () => ({
  mapsRepository: vi.fn(() => ({
    getNearbyPlaces: vi.fn().mockResolvedValue([]),
    getPlaceDetail: vi.fn().mockResolvedValue(null)
  }))
}))

// Mock composables
const mockUseRoute = {
  query: { lat: '37.99', lng: '-1.13' },
  replace: vi.fn()
}
```

**What to Mock:**

- Repository calls (API dependencies)
- External services (Google Maps API, AI SDK)
- Router methods (`push()`, `replace()`)
- Runtime config values
- Toast notifications and i18n

**What NOT to Mock:**

- Domain logic (data transformers like `buildPlaceDetail()`)
- Local state management (refs, computed)
- Component template rendering
- Vue composition API functions (`ref()`, `computed()`)

## Fixtures and Factories

**Test Data:** Not yet implemented

**When implementing, create factories in `tests/fixtures/`:**

```typescript
// app/modules/maps/domain/__tests__/fixtures.ts
export const createMockPlace = (overrides = {}): Place => ({
  id: 'place-1',
  name: 'Test Place',
  address: 'Test Address',
  location: { latitude: 37.99, longitude: -1.13 },
  rating: 4.5,
  userRatingCount: 100,
  primaryType: 'restaurant',
  types: ['restaurant', 'food'],
  distance: 0.5,
  ...overrides
})

export const createMockPlaceDetail = (overrides = {}): PlaceDetail => ({
  id: 'place-1',
  name: 'Test Place',
  phone: '+34 123 456 789',
  address: 'Test Address',
  rating: 4.5,
  googleMapsUri: 'https://maps.google.com/...',
  priceLevel: '$$',
  userRatingCount: 100,
  description: 'Test description',
  location: { latitude: 37.99, longitude: -1.13 },
  primaryType: 'restaurant',
  reviews: [],
  photos: [],
  ...overrides
})
```

**Location:** `app/modules/{module}/domain/__tests__/fixtures.ts`

## Coverage

**Requirements:** Not currently enforced

**When implementing, recommended targets:**

- Domain logic: 90%+ coverage
- Composables: 80%+ coverage
- Components: 70%+ coverage (focus on logic, less on template)
- Infrastructure: 80%+ coverage

**View Coverage:**

```bash
npm run test:coverage
# Opens coverage report in coverage/index.html
```

## Test Types

**Unit Tests:**

- **Scope:** Individual functions and domain logic
- **Location:** `{file}.test.ts` next to source
- **Examples:**
  - `buildPlaceDetail()` transformations
  - `buildUser()` user mapping
  - `formatDate()` utility
  - Composable state management (`useMaps.ts`)

**Integration Tests:**

- **Scope:** API interaction, repository behavior with mocked API
- **Location:** Same directory as unit tests
- **Examples:**
  - `mapsRepository.getNearbyPlaces()` with mock $api
  - `useAuth.login()` with mocked authentication
  - Composable with mocked repositories

**E2E Tests:**

- **Framework:** Not implemented - consider Playwright or Cypress
- **Scope:** Full user workflows
- **Examples:**
  - Login flow (auth page → dashboard)
  - Maps prospection (search → detail view)
  - Admin users management

## Common Patterns

**Async Testing (Vitest):**

```typescript
import { describe, it, expect } from 'vitest'

describe('useMaps', () => {
  it('loads nearby places', async () => {
    const { useMaps: composable } = useSetup(() => useMaps())

    await composable.searchPlaces()

    expect(composable.prospects.value.length).toBeGreaterThan(0)
  })

  it('handles loading state', async () => {
    const { useMaps: composable } = useSetup(() => useMaps())

    const promise = composable.searchPlaces()
    expect(composable.loading.value).toBe(true)

    await promise
    expect(composable.loading.value).toBe(false)
  })
})
```

**Error Testing:**

```typescript
it('handles API errors gracefully', async () => {
  const mockRepository = {
    getNearbyPlaces: vi.fn().mockRejectedValue(new Error('API Error'))
  }

  vi.doMock('~/modules/maps/infra', () => ({
    mapsRepository: vi.fn(() => mockRepository)
  }))

  const { useMaps: composable } = useSetup(() => useMaps())

  await expect(composable.searchPlaces()).rejects.toThrow()
})
```

**Vue Component Testing:**

```typescript
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import MapsFilters from './MapsFilters.vue'

describe('MapsFilters', () => {
  it('emits search event when button clicked', async () => {
    const wrapper = mount(MapsFilters, {
      props: {
        searchQuery: '',
        radius: 5,
        loading: false
      }
    })

    await wrapper.find('button').trigger('click')

    expect(wrapper.emitted('search')).toBeTruthy()
  })

  it('emits update:radius event on slider change', async () => {
    const wrapper = mount(MapsFilters, {
      props: {
        searchQuery: '',
        radius: 5,
        loading: false
      }
    })

    await wrapper.find('[role="slider"]').setValue(10)

    expect(wrapper.emitted('update:radius')[0]).toEqual([10])
  })
})
```

## Testing Strategy by Module

**Domain Tests:**

- Test all domain type builders (e.g., `buildPlaceDetail()`, `buildUser()`)
- Verify data transformation logic
- Assert type correctness

**Infrastructure Tests:**

- Mock `$api` calls and verify correct endpoints/parameters
- Test repository methods with mocked API responses
- Verify error handling

**UI/Composables Tests:**

- Test composable state initialization
- Verify API calls trigger correctly
- Test error handling and loading states
- Mock repository/API layer

**Components Tests:**

- Test props behavior
- Test event emissions
- Verify conditional rendering
- Mock child components and composables

## Missing Test Coverage Areas

**High Priority:**

- `app/modules/maps/ui/composables/useMaps.ts` (195 lines) - Complex state management
- `app/modules/maps/ui/components/PlaceInfoSummary.vue` (176 lines) - Heavy UI logic
- `app/plugins/api.ts` (93 lines) - Critical token refresh logic
- `app/modules/auth/ui/composables/useAuth.ts` - Authentication flow

**Medium Priority:**

- Repository methods (mapsRepository, usersRepository, authRepository)
- Domain builders (buildUser, buildPlaceDetail, buildPlaces)
- Utility functions (formatDate)

---

_Testing analysis: 2026-02-18_
