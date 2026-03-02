# External Integrations

**Analysis Date:** 2026-02-18

## APIs & External Services

**AI Generation & Chat:**

- Google Generative AI (Gemini 2.0 Flash) - Powers AI chat and review analysis
  - SDK/Client: @ai-sdk/google 3.0.29
  - Auth: `NUXT_GOOGLE_GENERATIVE_AI_API_KEY`
  - Endpoints:
    - `POST /api/ai/chat` (`server/api/ai/chat.post.ts`) - General chat interface
    - `POST /api/ai/review-analyzer` (`server/api/ai/review-analyzer.post.ts`) - Analyzes place reviews

**Maps & Locations:**

- Google Maps - Place discovery and visualization
  - SDK/Client: vue3-google-map 0.27.0
  - Endpoints: Uses Google Maps API (configured at client level)
  - Components: `app/modules/maps/ui/components/MapsView.vue`, `MapsMarker.vue`

**Backend API:**

- Custom API (configured via environment)
  - Connection: `NUXT_PUBLIC_API_BASE` environment variable
  - Client: `$api` provided by `app/plugins/api.ts`
  - Authentication: Bearer token via `nuxt-auth-utils`
  - Endpoints used:
    - `GET /prospecting-maps/nearby` - Fetch nearby places
    - `GET /prospecting-maps/place/{id}` - Fetch place details
  - Implementation: `app/modules/maps/infra/mapsRepository.ts`

## Data Storage

**Databases:**

- Not applicable - Frontend application, all data fetched from backend API

**File Storage:**

- Not applicable - No local file upload/storage functionality detected

**Caching:**

- Browser-based session caching via `nuxt-auth-utils`
- No persistent cache service detected

## Authentication & Identity

**Auth Provider:**

- Custom backend authentication (cookie-based sessions)
  - Implementation: `nuxt-auth-utils` 0.5.26 handles session management
  - Session storage: Encrypted HTTP-only cookies
  - Session password: `NUXT_SESSION_PASSWORD` (minimum 32 characters)

**Token Management:**

- Access tokens stored in session
- Automatic refresh on 401 responses
  - Refresh endpoint: `POST /api/auth/refresh` (`server/api/auth/refresh.post.ts`)
  - Implementation: `app/plugins/api.ts` handles token refresh and retry logic

**Session Endpoints:**

- `POST /api/auth/session` (`server/api/auth/session.post.ts`) - Set user session
- `DELETE /api/session` (provided by nuxt-auth-utils) - Clear session
- `GET /api/session` (provided by nuxt-auth-utils) - Fetch current session

**Authorization:**

- Role-based access control via middleware
- Middleware: `app/middleware/role.ts` - Validates user roles for protected routes

## Monitoring & Observability

**Error Tracking:**

- Not detected - No Sentry/Rollbar integration

**Logs:**

- Console logging only (standard JavaScript `console` methods)
- Development: Nuxt DevTools for debugging

## CI/CD & Deployment

**Hosting:**

- Not yet configured in codebase (environment-specific)
- Build command: `pnpm build` (creates `.output` directory)
- Preview command: `pnpm preview`
- Generate static: `pnpm generate`

**CI Pipeline:**

- Not detected - No GitHub Actions, GitLab CI, or other CI config found

## Environment Configuration

**Required env vars:**

- `NUXT_PUBLIC_API_BASE` - Backend API base URL
- `NUXT_SESSION_PASSWORD` - Session encryption key (min 32 chars)
- `NUXT_GOOGLE_GENERATIVE_AI_API_KEY` - GCP API key for Generative AI

**Public vs. Private:**

- `NUXT_PUBLIC_*` prefixed vars are exposed to client
- Other vars are server-only via `useRuntimeConfig()`

**Secrets location:**

- `.env.local` for local development (excluded from git)
- `.env.example` - Template only, no secrets included
- Production: Configured via platform-specific env var management

## Webhooks & Callbacks

**Incoming:**

- None detected

**Outgoing:**

- AI streaming responses handled via event streaming (no webhooks)

## API Integration Patterns

**Client-to-Server Communication:**

```typescript
// Maps API calls (app/modules/maps/infra/mapsRepository.ts)
- Fetch nearby places: GET with query params (latitude, longitude, radius)
- Fetch place details: GET with path param (place id)
- Uses: $api composable with bearer token auth

// AI Chat (server/api/ai/chat.post.ts)
- POST with body: { messages: UIMessage[] }
- Streams response via streamText()

// Review Analysis (server/api/ai/review-analyzer.post.ts)
- POST with body: { messages: UIMessage[], context: { reviews, restaurantName } }
- Streams response with restaurant-specific context
```

**Error Handling:**

- Automatic token refresh on 401 responses
- API errors propagated to client via standard HTTP status codes
- Session expiration triggers redirect to `/login` (app/plugins/api.ts)

**Headers & Authentication:**

- Bearer token added via Authorization header
- Tokens obtained from session cookies managed by nuxt-auth-utils
- Auto-refresh prevents user experience interruption

---

_Integration audit: 2026-02-18_
