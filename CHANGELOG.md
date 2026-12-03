# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.1.0] - 2026-12-02

### Added
- **Typed API controllers**: Added TypeScript request, response, and entity interfaces across `CatalogController`, `UsersController`, `ViewersController`, `GenresController`, and `CastController`, and re-exported them from `src/controllers/index.ts`.
- **Viewer profile management**: Added a "Manage Profiles" mode on the viewer picker (`src/pages/web/users/`) supporting profile editing (name, color, PIN, status, maturity rating, preferred audio/subtitle languages) and deletion, plus `getViewer`, `updateViewer`, and `deleteViewer` methods in `ViewersController`.
- **Admin user editing**: Added `/dashboard/users/edit/:id` (`UsersEdit`) and a shared `UserForm` supporting user profile/address details, role, and privileges.
- **Admin cast & genres CRUD**: Wired edit and delete flows (with confirmation modals) into `CastList`/`CastForm` and `GenresList`/`GenresForm`.
- **Admin catalog improvements**: Added server-side pagination, status/rating/episode-count columns, and a movie detail modal in `CatalogList`; added queue management methods and `createEpisode` to `CatalogController`; auto-suggested next season/episode numbers when adding episodes to an existing TV show.
- **Navigation**: Added a "Viewer Page" link to the admin header user menu (`MainMenu`).
- **Documentation**: Added issue triage and backlog audit in `docs/ISSUE_TRIAGE.md`.

### Changed
- **Admin login**: Replaced the duplicate `checkAuthentication` API call in `src/pages/admin/login/index.tsx` with `useAuth()` state for loading and role-based `<Navigate replace />` redirects, and added a submit button loading state.
- **Responsive admin UI**: Enabled automatic sidebar collapse at the `lg` breakpoint, added `minWidth: 0` to `MainBlock`, and added horizontal table scrolling (`scroll={{ x: 'max-content' }}`) and clearable responsive search inputs in `SearchTable` and `MainList`.
- **Admin catalog forms & episode view**: Refactored `CatalogCreate`, `CatalogView`, `MoviesForm`, `TvShowForm`, and `EpisodeForm` with stricter typing, duration/status formatting, and improved upload/error feedback.

### Fixed
- **SearchTable debouncing**: Fixed the debounced search handler in `src/components/searchTable/index.tsx` to debounce raw input values instead of synthetic React events.
- **Player typing**: Relaxed optional fields on the `Video` interface in `src/pages/web/player/index.tsx` to align with typed catalog responses.

## [1.0.3] - 2026-11-16

### Changed
- Improved authentication components (`AuthProvider`, `ProtectedRoutes`) and API client session-refresh handling.

## [1.0.2] - 2026-11-16

### Fixed
- Fixed next episode button behavior and updated the episode path parameter in the web player when switching episodes.

## [1.0.1] - 2026-11-13

### Changed
- Improved `README.md` and updated `docker-compose.yaml`.

### Fixed
- Resolved dependency vulnerabilities.

## [1.0.0] - 2026-11-12

### Added
- Initial FloxFlix UI release with updated branding, color palette, logos, and GitHub release workflows.
