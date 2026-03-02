# Codebase Concerns

**Analysis Date:** 2026-02-18

## Tech Debt

**Unsafe type casting in error handling:**

- Issue: `catch (error: any)` pattern used in critical auth flow without proper type narrowing
- Files: `server/api/auth/refresh.post.ts` (line 33), `app/plugins/api.ts` (line 66)
- Impact: Accessing undefined properties on error objects can cause runtime failures. Proper error types aren't enforced at compile time, masking potential bugs
- Fix approach: Create strict error types and use type guards. Define `interface AuthError { data?: { message: string } }` and validate before accessing properties

**Untyped generic API calls:**

- Issue: `T = any` default in generic parameters allows untyped API responses
- Files: `app/plugins/api.ts` (line 57)
- Impact: No type safety on API responses, runtime errors if API contracts change
- Fix approach: Remove `any` default, require explicit typing for all API calls. Update signature to `api<T>(request, options)`

**Bare console methods in production code:**

- Issue: Multiple `console.error()`, `console.warn()` calls used for error reporting instead of structured logging
- Files: `app/modules/maps/ui/composables/useMaps.ts` (lines 65, 82, 89, 111), `app/modules/users/infra/usersRepository.ts`
- Impact: No centralized error tracking, hard to debug production issues, noisy logs in browser DevTools
- Fix approach: Replace with structured error logging utility that sends to error tracking service. Create `useLogger` composable

**Unhandled promise rejections:**

- Issue: Async operations in composables without guarantee of error handling (e.g., `geolocate()` in `useMaps.ts` line 94 returns promise but no caller awaits)
- Files: `app/modules/maps/ui/composables/useMaps.ts` (lines 87-137), `app/modules/maps/ui/components/MapsProspection.client.vue`
- Impact: Silent failures, user doesn't know geolocation failed, map operations may hang
- Fix approach: Ensure all async operations are properly awaited, add timeout handling with user feedback

## Known Bugs

**Geolocation timeout not handled for slow networks:**

- Symptoms: User clicks "Use my location", browser geolocation API called with 10-second timeout (line 133), but no UI feedback after timeout expires
- Files: `app/modules/maps/ui/composables/useMaps.ts`
- Trigger: Click geolocate button on slow network connection
- Workaround: User can manually enter location in search

**Search state not preserved on browser back:**

- Symptoms: URL contains search params (lat, lng, radius, query) but state refs aren't hydrated on initial route entry
- Files: `app/modules/maps/ui/composables/useMaps.ts` (lines 37-46)
- Trigger: Bookmark search result, close tab, reopen bookmark, params visible but map doesn't load results
- Workaround: Click search button again

**Missing validation on file uploads:**

- Symptoms: User avatar and file inputs in `UsersAddModal` and `UsersEditUserModal` allow any file type
- Files: `app/modules/users/infra/usersRepository.ts` (lines 37, 58)
- Trigger: User uploads non-image file as avatar
- Workaround: Server validation catches it, but user gets generic error

## Security Considerations

**API key exposure in client-side config:**

- Risk: Google Maps API key in `nuxt.config.ts` marked as `public.googleMapsApiKey`. If unrestricted, malicious actors can use it
- Files: `nuxt.config.ts` (line 38)
- Current mitigation: Assumed to be restricted to application domain in Google Cloud Console
- Recommendations: Verify API key restrictions are set in Google Console. Consider proxying through server endpoint if not restricted

**XSS vulnerability in markdown rendering:**

- Risk: `marked.parse()` output directly injected with `v-html` without sanitization
- Files: `app/modules/ai/ui/components/AiChat.vue` (line 18)
- Current mitigation: Using `marked` library (not user input), but AI response content isn't sanitized
- Recommendations: Use `sanitize-html` library or DOMPurify. Add CSP headers. Set `marked.setOptions({ breaks: true, gfm: true })` with `strict: true`

**Plaintext password handling in forms:**

- Risk: Password fields accepted in `UsersChangePasswordCommand` and `CreateUserCommand` transmitted over HTTP (if not HTTPS)
- Files: `app/modules/users/infra/usersRepository.ts` (line 30)
- Current mitigation: HTTPS enforced (assumed in production)
- Recommendations: Ensure HTTPS enforced at Nuxt config level. Add password strength validation on client

**Insufficient CSRF protection:**

- Risk: HTTPS-only not explicitly enforced, CORS not visible in config
- Files: `nuxt.config.ts`
- Current mitigation: `nuxt-auth-utils` may provide session-based protection
- Recommendations: Add explicit CORS configuration, verify CSRF middleware active

**Unvalidated AI responses displayed to users:**

- Risk: AI responses from Google Generative AI sent directly to frontend without content filtering
- Files: `server/api/ai/review-analyzer.post.ts`, `server/api/ai/chat.post.ts`
- Current mitigation: System prompt sets boundaries, but no runtime validation
- Recommendations: Add response validation layer, implement content policy checker, log AI responses for monitoring

## Performance Bottlenecks

**Google Maps API loaded on every map page load:**

- Problem: No caching or lazy loading of Google Maps SDK
- Files: `app/modules/maps/ui/composables/useMaps.ts` (line 51)
- Cause: SDK loaded via script tag in HTML, geocoding/reverse geocoding instantiate new Geocoder each call
- Improvement path: Cache Geocoder instance in composable, use Vue 3's onMounted cleanup, consider web workers for geocoding

**Inefficient error-prone ref mutation in useUsers:**

- Problem: `watch(q, ...)` debounces but multiple watchers may trigger full refetch
- Files: `app/modules/users/ui/composables/useUsers.ts` (lines 121-132)
- Cause: `watch([roleFilter, statusFilter])` always resets page to 1, combined with search watch causes cascading fetches
- Improvement path: Debounce filter changes, merge watchers, add request deduplication

**No request cancellation on component unmount:**

- Problem: In-flight API requests continue even after composable is torn down
- Files: `app/modules/maps/ui/composables/useMaps.ts`, `app/modules/users/ui/composables/useUsers.ts`
- Cause: `$api` calls in composables don't use AbortController
- Improvement path: Wrap API calls with AbortController, cancel on composable cleanup

**Markdown parsing synchronous and blocks UI:**

- Problem: `marked.parse()` called on render for every AI message
- Files: `app/modules/ai/ui/components/AiChat.vue` (line 68)
- Cause: No caching, no async parsing, large responses cause jank
- Improvement path: Memoize parsed markdown, use `{async: true}` and wrap in suspense, virtualize long conversations

**Excessive deep watchers on chat messages:**

- Problem: `watch(..., { deep: true })` on every new message part
- Files: `app/modules/ai/ui/components/AiChat.vue` (lines 109-117)
- Cause: Deep watching chat array triggers on every character in streaming response
- Improvement path: Replace with shallow watcher on message.id, check delta only

## Fragile Areas

**useMaps.ts composable - tightly coupled to browser APIs:**

- Files: `app/modules/maps/ui/composables/useMaps.ts`
- Why fragile: Directly uses `window.google.maps` (line 51, 72), `navigator.geolocation` (line 88), modifies URL query params. Hard to test, breaks on SSR
- Safe modification: Extract Google Maps usage to separate composable, mock window.google in tests, use `#client` components only
- Test coverage: No unit tests visible for geocoding or geolocation logic

**API plugin with implicit state sharing:**

- Files: `app/plugins/api.ts`
- Why fragile: Singleton `baseApi` and `refreshPromise` shared across all requests. Race conditions possible if multiple 401s received simultaneously
- Safe modification: Use request-scoped state, add request queuing for token refresh
- Test coverage: No tests for token refresh race condition or retry logic

**Error handling inconsistency across modules:**

- Files: `app/modules/users/ui/composables/useUsers.ts` uses `FetchError<Error>` casting, but `useMaps.ts` uses generic error objects
- Why fragile: Different modules handle errors differently, hard to add global error handling
- Safe modification: Create unified error handling abstraction, standardize error shape
- Test coverage: No error scenario tests visible

**Role-based authorization middleware missing:**

- Files: `app/middleware/role.ts` exists but routing config not visible
- Why fragile: Any user can access `/users` page if authentication bypassed
- Safe modification: Add route-level role checks in middleware, validate on every protected route
- Test coverage: No auth tests visible

## Scaling Limits

**In-memory search state in maps:**

- Current capacity: `prospects` ref stores unlimited place results in memory
- Limit: Large search radius (5km with many results) could load hundreds of markers into memory
- Scaling path: Implement pagination or virtual scrolling, cluster markers, server-side filtering

**AI conversation history unbounded:**

- Current capacity: Chat messages stored indefinitely in browser state
- Limit: Long conversations (1000+ messages) cause memory pressure and slow rendering
- Scaling path: Implement message windowing, persist to server, implement cleanup on session end

**No pagination in users list:**

- Current capacity: Default limit is 10, but response could be larger
- Limit: If backend returns all users, table renders all rows
- Scaling path: Add explicit pagination UI, enforce max results on server

## Dependencies at Risk

**@ai-sdk/google with pinned major version:**

- Risk: Major version 3.x, no minor version constraint. Breaking changes in future versions will break builds
- Impact: `npm install` on fresh checkout may fail if 4.x released
- Migration plan: Add `"@ai-sdk/google": "^3.0.29"` → test before upgrading, or use `"^3.0.0"` to allow patch fixes

**Marked library with no sanitization:**

- Risk: `marked` 17.0.2 parses but doesn't sanitize HTML, XSS vector if AI responses include malicious scripts
- Impact: Injected scripts could steal session tokens
- Migration plan: Add DOMPurify post-processing or switch to `markdown-it` with sanitization plugin

**Vue 3.5.26 approaching end-of-life:**

- Risk: Security vulnerabilities in older versions not backported
- Impact: Known CVEs in Vue 3.5.x may affect application
- Migration plan: Plan upgrade path to latest Vue 3 or Vue 4 (if released)

**No lockfile version visible - pnpm 10.24.0:**

- Risk: pnpm major version 10, pinned exact version. If development env upgrades, lock file conflicts
- Impact: Different installations may have different transitive dependencies
- Migration plan: Regularly run `pnpm update --latest`

## Missing Critical Features

**No offline support:**

- Problem: Application requires network, no service worker or local caching
- Blocks: Users can't view previously loaded maps or user data when offline
- Workaround: None - must be online

**No user preferences/settings:**

- Problem: No way to persist user preferences (theme, language, default map location)
- Blocks: User must reconfigure on every session
- Workaround: Use browser localStorage manually (not implemented)

**No audit logging:**

- Problem: User actions (create user, change password, search) not logged
- Blocks: Security incidents can't be traced, compliance requirements unmet
- Workaround: Check server-side logs if available

## Test Coverage Gaps

**Composables untested:**

- What's not tested: `useMaps.ts`, `useUsers.ts`, `useAuth.ts` - all core business logic
- Files: `app/modules/*/ui/composables/*.ts`
- Risk: Refactoring breaks features silently, pagination bugs go unnoticed, geolocation errors cause bad UX
- Priority: High

**API plugin error handling untested:**

- What's not tested: 401 token refresh retry, concurrent refresh race conditions, session expiration handling
- Files: `app/plugins/api.ts`
- Risk: Stale tokens sent, users stuck in unauthenticated state, race conditions cause duplicate requests
- Priority: High

**AI endpoints no validation tests:**

- What's not tested: Missing API key error, empty messages validation, stream response handling
- Files: `server/api/ai/*.post.ts`
- Risk: Silent failures, malformed requests not caught
- Priority: Medium

**Vue components untested:**

- What's not tested: User interactions, form submissions, loading states, error displays
- Files: `app/modules/*/ui/components/*.vue`
- Risk: UI breaks without detection, accessibility regressions, form validation gaps
- Priority: Medium

**Integration tests missing:**

- What's not tested: Login → search → place detail → AI analysis flow end-to-end
- Files: No E2E test directory visible
- Risk: Feature interactions break unnoticed, deployment regressions
- Priority: High

---

_Concerns audit: 2026-02-18_
