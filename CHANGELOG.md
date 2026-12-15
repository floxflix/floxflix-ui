# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Changed
- **Documentation & screenshots**: Replaced placeholder screenshot images in `docs/screenshots/` with web client and admin dashboard captures using original sample titles and artwork; refreshed `README.md`, `CHANGELOG.md`, and `issues.md`.

## [1.1.2] - 2026-12-15

### Added
- **Main genre carousels** (`GenresController`, `GenresList`, `GenreForm`, `src/pages/web/movies/index.tsx`): Added `is_main` support to genre creation/editing, an inline "Main" toggle checkbox in the admin genres table, and dynamic main-genre carousel rows in the web client.
- **Per-user viewer management** (`/dashboard/users/:id/viewers`, `UsersList`, `ViewersList`, `ViewersController.listViewersByUser`): Scoped admin viewer management under each user's row actions so admins can manage profiles per user account.

### Changed
- **Role presets & default privileges** (`src/utils/privileges.ts`): Replaced the `Member` preset with `Viewer` (`Viewer` / `Editor` / `Admin`) and expanded `DEFAULT_USER_PRIVILEGES` to include full viewer profile management (`viewer:read`, `viewer:write`, `viewer:update`, `viewer:delete`) alongside `catalog:read`.
- **Playback resume & progress reporting** (`src/components/video/videoPlayer.tsx`): Moved automatic resume seeking to the `play` event, floored reported `position_seconds` to whole seconds, and reported progress on fullscreen changes.
- **Admin sidebar route highlighting** (`src/components/menu/index.tsx`): Matched the longest active menu path prefix so nested routes highlight the expected navigation item.

## [1.1.1] - 2026-12-07

### Added
- **Admin dashboard overview** (`src/pages/admin/home/index.tsx`): Replaced the placeholder home screen with KPI stat cards (catalog, viewers, genres, cast, users, queue), quick actions, live conversion queue status with worker start and finished-job cleanup controls, active FFmpeg transcoding profile summary, and recently added catalog table.
- **Admin viewer management** (`/dashboard/viewers`): Added full viewers CRUD (`ViewersList`, `ViewerForm`) with profile details drawer, PIN/maturity/language preferences, and quick-launch into the web client.
- **FFmpeg transcoding settings** (`/dashboard/settings/ffmpeg`): Added `SettingsController` and an admin configuration UI (`FFmpegSettingsPage`) with 6 hardware presets (Raspberry Pi / ARM SBC, Low-Spec PC / NAS, Smart TV Compatible, Mini-PC / VAAPI, High-Spec / NVENC, Apple Silicon / VideoToolbox), video/audio stream-copy & encode controls, subtitle extraction policy, adaptive bitrate (ABR) ladder editor, HLS output settings, live command preview, and reset-to-defaults.
- **Scoped module:action privileges** (`src/utils/privileges.ts`, `RequirePrivilege`, `PrivilegesSelector`): Added granular `module:action` permissions across `catalog`, `viewer`, `genres`, `cast`, `users`, `queue`, and `settings` with wildcard (`*`, `module:*`) and legacy flat-privilege normalization, grouped checkbox selector, and Member / Editor / Admin role presets.
- **Watch progress & Continue Watching** (`WatchProgressController`, `src/utils/viewer.ts`): Added viewer UUID persistence, throttled playback progress reporting (15s interval, pause, seek, episode end, and `navigator.sendBeacon` on `pagehide`/`visibilitychange`), automatic resume on `loadedmetadata` with a "Resumed from / Start over" banner, TV show hero Resume / Start Over actions, episode watched markers, and a removable "Continue Watching" row on the web catalog.
- **Ingested files ledger** (`src/pages/admin/catalog/IngestedFilesSection.tsx`): Added deduplication lock inspection and removal to admin movie detail modals and TV show views.
- **Authenticated HLS streaming**: Configured video.js VHS requests and `<video>` elements with `withCredentials` / `crossOrigin="use-credentials"` and automatic 401 session-refresh recovery with cooldown.

### Changed
- **Viewer picker & navbar**: Enforced `viewer:*` and `catalog:read` privileges on the profile picker, added PIN-protected lock badges, maturity rating / inactive tags, a "Switch Profile" item in the web navbar dropdown, and Dashboard / Logout actions on the profile picker.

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
