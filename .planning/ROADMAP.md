# Roadmap: NyV Blacklist Feature

**Project:** NyV Frontend — Blacklist Feature
**Created:** 2026-02-25
**Depth:** Quick
**Total Phases:** 2
**Requirements:** 24/24 mapped

---

## Phases

- [x] **Phase 1: Data Layer** - Domain types, repository, and composable that power all blacklist interactions
- [x] **Phase 2: Blacklist UI** - Table view, place detail integration, navigation, and i18n strings

---

## Phase Details

### Phase 1: Data Layer

**Goal**: The blacklist data layer is complete and testable — types, DTOs, repository, and composable are wired to the real API endpoints
**Depends on**: Nothing (builds on existing codebase patterns)
**Requirements**: INFRA-01, INFRA-02, INFRA-03, INFRA-04, INFRA-05, COMP-01, COMP-02, COMP-03, COMP-04, COMP-05, COMP-06
**Success Criteria** (what must be TRUE):

1. A commercial user's blacklist items are returned from the correct API endpoint with pagination and name/type/address search applied
2. An admin user's global blacklist items are returned from the correct API endpoint using the same composable
3. Calling addToBlacklist/removeFromBlacklist sends a PUT request to the role-appropriate endpoint with the correct payload
4. Debounced search and filter state changes trigger API refetches without duplicate calls
   **Plans**: TBD

### Phase 2: Blacklist UI

**Goal**: Users can view and manage their blacklist through a dedicated table page and remove places from it; commercial users can also blacklist a place from its detail page
**Depends on**: Phase 1
**Requirements**: TABLE-01, TABLE-02, TABLE-03, TABLE-04, TABLE-05, TABLE-06, DETAIL-01, DETAIL-02, DETAIL-03, NAV-01, NAV-02, NAV-03, I18N-01
**Success Criteria** (what must be TRUE):

1. A commercial or admin user can open the blacklist table from the maps header sub-menu button and see their blacklisted places paginated
2. A user can filter the blacklist by name (search input), type, and sort order, and the table updates to reflect results
3. A user can click the remove action on a table row and the place disappears from the list
4. A commercial or admin user can blacklist a place from the place detail page and receive a success or error toast
5. All blacklist UI text (headers, buttons, filters, toasts, empty states) is displayed in Spanish
   **Plans**: 02-A (Table View + Navigation + i18n), 02-B (Place Detail Integration)

---

## Progress

| Phase           | Plans Complete | Status   | Completed  |
| --------------- | -------------- | -------- | ---------- |
| 1. Data Layer   | 2/2            | Complete | 2026-02-25 |
| 2. Blacklist UI | 2/2            | Complete | 2026-02-25 |
