# Technology Stack

**Analysis Date:** 2026-02-18

## Languages

**Primary:**

- TypeScript 5.9.3 - Full codebase including Vue components, server routes, and utilities
- Vue 3.5.26 - UI component framework
- JavaScript - HTML/CSS bundling and configuration

## Runtime

**Environment:**

- Node.js (via Nuxt, version managed by pnpm)

**Package Manager:**

- pnpm 10.24.0 - Mono package manager with deterministic lockfile
- Lockfile: `pnpm-lock.yaml` present

## Frameworks

**Core:**

- Nuxt 4.2.2 - Full-stack Vue framework with SSR/SSG support
- Vue Router 4.6.4 - Client-side routing
- Vue 3.5.26 - Component framework

**UI Components:**

- Nuxt UI 4.3.0 - Headless UI component library
- Tailwind CSS 4.1.18 - Utility-first CSS framework
- Nuxt Icon 2.2.0 - Icon components

**Image Handling:**

- Nuxt Image 2.0.0 - Image optimization and delivery

**Internationalization:**

- @nuxtjs/i18n 10.2.1 - Multi-language support

**AI/ML:**

- ai 6.0.86 - AI SDK for stream handling and message processing
- @ai-sdk/google 3.0.29 - Google Generative AI client
- @ai-sdk/vue 3.0.86 - Vue composables for AI integrations

**Maps:**

- vue3-google-map 0.27.0 - Google Maps Vue 3 integration

**Authentication:**

- nuxt-auth-utils 0.5.26 - Session and authentication utilities for Nuxt

**Markdown:**

- marked 17.0.2 - Markdown parser for rendering AI responses

**Schema Validation:**

- zod 4.3.5 - TypeScript-first schema declaration and validation

## Build & Development Tools

**Build:**

- Nuxt build system (built-in)
- ESBuild - JavaScript bundler (via Nuxt)

**Linting & Formatting:**

- ESLint 9.39.2 - Code linting
- @nuxt/eslint 1.12.1 - Nuxt-specific ESLint rules
- Prettier 3.7.4 - Code formatter
- eslint-plugin-prettier 5.5.4 - Prettier integration for ESLint
- eslint-config-prettier 10.1.8 - Disable conflicting ESLint rules

**Development:**

- Nuxt DevTools - Built-in Nuxt debugging tools

## Key Dependencies

**Critical:**

- @ai-sdk/google - Enables Google Generative AI integration for chat and review analysis
- nuxt-auth-utils - Manages session-based authentication with token refresh
- vue3-google-map - Powers place maps display with markers and details

**Infrastructure:**

- marked - Renders markdown from AI streamed responses
- zod - Runtime validation of API responses and form data
- Tailwind CSS - Styling foundation for all components

## Configuration

**Environment:**

- `.env.local` - Local development environment variables
- `.env.example` - Template for required environment configuration

**Required Environment Variables:**

- `NUXT_PUBLIC_API_BASE` - Backend API URL for place data and user management
- `NUXT_GOOGLE_GENERATIVE_AI_API_KEY` - Google Generative AI API key for Claude/Gemini models
- `NUXT_SESSION_PASSWORD` - Minimum 32 character secret for session encryption

**Build & Runtime Configuration:**

- `nuxt.config.ts` - Main Nuxt configuration file
- `tsconfig.json` - TypeScript configuration (references generated .nuxt configs)
- `app.config.ts` - Application-level config (UI color overrides)
- `i18n/index.ts` - Internationalization locale configuration

## Platform Requirements

**Development:**

- Node.js 18+ (inferred from pnpm usage and TypeScript version)
- pnpm 10.24.0+ package manager

**Production:**

- Node.js 18+ runtime environment
- Environment variables configured (API base, API keys, session password)
- Google Cloud Platform account with Generative AI API enabled

**Build Target:**

- SSR (Server-Side Rendering) ready - Nuxt 4 with server routes
- Deployable to Node.js hosting platforms (Vercel, AWS Lambda, Docker, etc.)
- Can generate static sites via `nuxt generate` command

---

_Stack analysis: 2026-02-18_
