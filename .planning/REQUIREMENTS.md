# Requirements: NyV Blacklist Feature

**Defined:** 2026-02-25
**Core Value:** Users can efficiently manage which restaurants they don't want to see, keeping their prospecting results clean and relevant.

## v1 Requirements

### Domain & Infrastructure

- [x] **INFRA-01**: Blacklist domain types defined (BlacklistPlace interface with id, name, type, address, rating, userRatingCount, createdAt)
- [x] **INFRA-02**: Blacklist DTOs and builder function to transform API response to domain entity
- [x] **INFRA-03**: Blacklist API paths defined for all 4 endpoints (GET blacklist, GET blacklist/global, PUT blacklist, PUT blacklist/global)
- [x] **INFRA-04**: Blacklist repository with methods: getBlacklist (commercial), getGlobalBlacklist (admin), assignToBlacklist (commercial), assignToGlobalBlacklist (admin)
- [x] **INFRA-05**: Blacklist query type with pagination (page, limit) and filters (name, type, address, order, orderBy)

### Blacklist Composable

- [x] **COMP-01**: useBlacklist composable manages blacklist state (items, pagination, loading, filters)
- [x] **COMP-02**: useBlacklist automatically calls the correct endpoint based on user role (commercial = personal, admin = global)
- [x] **COMP-03**: useBlacklist supports search by name with debounced input (300ms, matching useUsers pattern)
- [x] **COMP-04**: useBlacklist supports sorting by rating (ASC/DESC)
- [x] **COMP-05**: useBlacklist supports filter by type and address
- [x] **COMP-06**: useBlacklist exposes addToBlacklist(placeId) and removeFromBlacklist(placeId) methods that call the correct PUT endpoint based on role

### Blacklist Table View

- [x] **TABLE-01**: Blacklist table component following UsersTable pattern (UTable with render-function columns, pagination, filters)
- [x] **TABLE-02**: Table displays columns: name, type, address, rating, userRatingCount, createdAt, actions
- [x] **TABLE-03**: Table has search input for filtering by name
- [x] **TABLE-04**: Table has filter selects for type and sort order
- [x] **TABLE-05**: Table has pagination (UPagination) synced with API pagination
- [x] **TABLE-06**: Table has remove action button per row to unblacklist a place (calls PUT with assign: false)

### Place Detail Integration

- [x] **DETAIL-01**: Blacklist button on place detail page (/maps/[id]) to add the current place to the blacklist
- [x] **DETAIL-02**: Blacklist button calls the correct PUT endpoint based on user role (commercial = /blacklist, admin = /blacklist/global)
- [x] **DETAIL-03**: Success/error toast feedback after blacklist action

### Navigation & UI

- [x] **NAV-01**: Sub-menu button in maps page header (DashboardSubMenu) to navigate to blacklist view
- [x] **NAV-02**: Blacklist view is a new page or route within the maps module
- [x] **NAV-03**: Navigation back from blacklist to maps search view

### i18n

- [x] **I18N-01**: All blacklist UI strings added to Spanish locale (table headers, button labels, filters, toasts, empty states)

## v2 Requirements

### Enhanced Filtering

- **FILTER-01**: Filter blacklist by date range (createdAt)
- **FILTER-02**: Export blacklist to CSV

### Blacklist Indicator

- **IND-01**: Show blacklist count badge on the sub-menu button

## Out of Scope

| Feature                                        | Reason                                            |
| ---------------------------------------------- | ------------------------------------------------- |
| Blacklist from prospect card in search results | Keep action intentional — detail page only        |
| Admin viewing individual commercial blacklists | Admin manages only global; matches business rule  |
| Bulk blacklist operations                      | One place at a time sufficient for v1             |
| Blacklist history/audit log                    | Not needed for v1                                 |
| Blacklist indicator on place detail            | Blacklisted places don't appear in search results |

## Traceability

| Requirement | Phase   | Status   |
| ----------- | ------- | -------- |
| INFRA-01    | Phase 1 | Complete |
| INFRA-02    | Phase 1 | Complete |
| INFRA-03    | Phase 1 | Complete |
| INFRA-04    | Phase 1 | Complete |
| INFRA-05    | Phase 1 | Complete |
| COMP-01     | Phase 1 | Complete |
| COMP-02     | Phase 1 | Complete |
| COMP-03     | Phase 1 | Complete |
| COMP-04     | Phase 1 | Complete |
| COMP-05     | Phase 1 | Complete |
| COMP-06     | Phase 1 | Complete |
| TABLE-01    | Phase 2 | Complete |
| TABLE-02    | Phase 2 | Complete |
| TABLE-03    | Phase 2 | Complete |
| TABLE-04    | Phase 2 | Complete |
| TABLE-05    | Phase 2 | Complete |
| TABLE-06    | Phase 2 | Complete |
| DETAIL-01   | Phase 2 | Complete |
| DETAIL-02   | Phase 2 | Complete |
| DETAIL-03   | Phase 2 | Complete |
| NAV-01      | Phase 2 | Complete |
| NAV-02      | Phase 2 | Complete |
| NAV-03      | Phase 2 | Complete |
| I18N-01     | Phase 2 | Complete |

**Coverage:**

- v1 requirements: 24 total
- Mapped to phases: 24
- Unmapped: 0

---

_Requirements defined: 2026-02-25_
_Last updated: 2026-02-25 after 02-B execution — All v1 requirements complete (24/24)_
