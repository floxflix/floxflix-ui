# Issue triage and backlog plan

Audit of **floxflix/floxflix** and **floxflix/floxflix-ui** done on **2026-11-17**.

- Backend snapshot: `77835e5` (23 issues: 11 open, 12 closed; plus 12 closed PRs)
- UI snapshot: `38254e3` (4 issues, all open)
- Existing drafts cross-checked: [`issues.md`](../issues.md) and [`docs/PROPOSED_ISSUES.md`](PROPOSED_ISSUES.md)

The draft files were written against much older commits (`f360920`, `b0c81d5`). Several of their
entries are **already fixed**, a few have corrected scope, and some line references have moved. This
document records what changed, the label system now applied to both repositories, and the issues that
are still worth opening.

---

## 1. What changed since the drafts were written

| Draft | Status | Evidence at current HEAD |
| --- | --- | --- |
| `issues.md` #1 — episode shows "Video not available" | **Still valid**, scope corrected | `src/pages/web/player/index.tsx:69-79,104`. Only a cold load/refresh fails; clicking through from the show page keeps `video` in state. See [A](#a-bug-a-direct-link-to-an-episode-shows-video-not-available). |
| `issues.md` #2 — Cast page empty, Add leads nowhere | **Fixed** | `CastList` now calls `listCast()` and opens `CastForm` in a modal (`src/pages/admin/cast/list.tsx:15-37,98-105`). |
| `issues.md` #3 — Edit/Delete buttons inert | **Still valid** | Catalog, episodes, genres, cast and users still render buttons with no handler. See [D](#d-bug-row-actions-in-catalog-episodes-genres-and-cast-do-nothing). |
| `issues.md` #4 — controllers capture the token at construction | **Fixed** | `src/controllers/apiClient.ts` is a shared client with a 401 → refresh → replay interceptor; controllers only call `createApiClient()`. |
| `issues.md` #5 — AuthProvider double authentication check | **Fixed** | `src/components/authentication/authProvider.tsx:65-67` runs one effect over a stable callback. |
| `issues.md` #6 — next-episode prompt unreliable | **Still valid** | `src/components/video/videoPlayer.tsx:166,185,191-209`. |
| `issues.md` #7 — `VITE_DEFAULT_NEXT_EPISODE_OFFSET` unused | **Still valid** | Defined at `src/env.ts:19`, never read anywhere else. |
| `issues.md` #8 — no CI for lint/typecheck/build | **Still valid** | `.github/workflows/` contains only `release.yml` (tag → image). |
| `issues.md` #9 — third-party placeholder images | **Still valid**, plus a second bug | Hotlinks at `videoPlayer.tsx:117`, `videoCard.tsx:31,53`, `player/index.tsx:42,118`. The fallback in the `<img>` tags is unreachable. See [F](#f-bug-missing-artwork-renders-a-broken-image-because-the-placeholder-fallback-is-unreachable). |
| `issues.md` #10 — accessibility pass | **Still valid** | 8 `alt`/`aria-*`/`role` attributes in `src/`; no `:focus`/`:focus-visible` rules in `index.css`. |
| `issues.md` #11 — dead code and scaffolding | **Mostly valid** | `console.log(playerRef.current)` is gone, everything else remains. Add the debug `fmt.Printf` in the API. |
| `issues.md` #12 — random hero/Trending, swallowed fetch errors | **Still valid** | `src/pages/web/movies/index.tsx:16-22,44-48`. |
| `PROPOSED_ISSUES` #1 viewer session/PIN | **Filed** as UI #1 | Still open and blocked on API #30. |
| `PROPOSED_ISSUES` #2 Continue Watching | **Filed** as UI #2 | Still open and blocked on API #31/#30. |
| `PROPOSED_ISSUES` #3 watched markers | **Filed** as UI #3 | Still open and blocked on API #32. |
| `PROPOSED_ISSUES` #4 catalog pagination | **Still valid**, not filed | `catalogController.listVideosByType` sends no `page`/`per_page`. |
| `PROPOSED_ISSUES` #5 real search | **Still valid**, not filed | Navbar magnifier/bell have no handlers (`navbar.tsx:107-108`). |
| `PROPOSED_ISSUES` #6 subtitles | **Filed** as UI #4 | Still open and blocked on API #33. |
| `PROPOSED_ISSUES` #7 uploads survive navigation | **Still valid**, not filed | Upload state lives in `CatalogCreate` component state; unmounting cancels the UI. |
| `PROPOSED_ISSUES` #8 dashboard home | **Still valid**, not filed | `src/pages/admin/home/index.tsx` renders `<h1>Home</h1>`. |
| `PROPOSED_ISSUES` #9 expired sessions handled in one place | **Fixed** | `apiClient.ts` dispatches `SESSION_EXPIRED_EVENT`; `authProvider.tsx:69-75` listens and clears the session. |
| `PROPOSED_ISSUES` #10 automated tests | **Still valid**, not filed | No test script or test dependency in `package.json`. |

**Recommendation:** after the still-valid entries are opened as issues, delete both draft files or
replace them with a pointer to the GitHub backlog. Keeping three overlapping lists (GitHub,
`issues.md`, `PROPOSED_ISSUES.md`) is how the stale ones happened in the first place.

---

## 2. Label system (applied to both repositories)

The two repositories now share one taxonomy. `floxflix` already had `security` and `size:*`;
`floxflix-ui` was missing both, so they were added there as well.

### Type — exactly one per issue

| Label | Color | Meaning |
| --- | --- | --- |
| `bug` | `d73a4a` | Existing behaviour is wrong |
| `enhancement` | `a2eeef` | New capability or improvement |
| `documentation` | `0075ca` | Docs, templates, changelog |
| `tech-debt` | `6e7781` | Cleanup, refactor, scaffolding |
| `dependencies` | `0366d6` | Dependency or toolchain upgrade |
| `ci` | `1d76db` | CI, release automation |

### Cross-cutting modifiers — zero or more

| Label | Color | Meaning |
| --- | --- | --- |
| `security` | `d73a4a` | Authn/authz, data exposure, injection |
| `performance` | `d93f0b` | Latency, CPU, memory, throughput |
| `accessibility` | `5319e7` | Keyboard, screen reader, captions |
| `blocked` | `000000` | Waiting on another issue or repository |
| `needs-design` | `d4c5f9` | A data-model or design decision must land first |
| `help wanted` | `008672` | Open for outside contribution |
| `good first issue` | `7057ff` | Small, well-scoped, newcomer-friendly |

### Size — one per issue once estimated

| Label | Meaning |
| --- | --- |
| `size: XS` | Under an hour |
| `size: S` | An afternoon |
| `size: M` | A day or two |
| `size: L` | A week, or several PRs |

### Area — one, at most two

| Label | Color | Scope |
| --- | --- | --- |
| `area: api` | `bfd4f2` | HTTP handlers, routes, data model |
| `area: auth` | `d4c5f9` | Login, tokens, viewers, PIN, permissions |
| `area: media` | `f9d0c4` | Queue, ffmpeg, storage, streaming |
| `area: player` | `c2e0c6` | Viewer playback experience |
| `area: catalog` | `fef2c0` | Browsing, rows, cards, catalog management |
| `area: admin` | `e99695` | Dashboard, users, genres, cast |
| `area: deploy` | `c5def5` | Docker, Kubernetes, manifests, CI |

**Rules of thumb**

- Do not encode priority as a label. GitHub Projects has a Priority field; a `P0/P1/P2` label set
  drifts as soon as the board does.
- `blocked` is only useful with a comment naming the blocker. Every blocked issue below says which
  issue unblocks it.
- Avoid stacking areas. If an issue genuinely spans two, split it or pick the side that owns the fix.

### Applied to open issues

**floxflix**

| # | Labels |
| --- | --- |
| 35 | `documentation` `performance` `size: L` `help wanted` |
| 34 | `enhancement` `size: M` `area: api` `needs-design` |
| 33 | `enhancement` `size: L` `area: api` `area: media` `accessibility` |
| 32 | `enhancement` `size: M` `area: api` `blocked` |
| 31 | `enhancement` `size: L` `area: api` `blocked` |
| 30 | `enhancement` `security` `size: L` `area: api` `area: auth` `needs-design` |
| 13 | `bug` `size: M` `area: media` `performance` |
| 6 | `bug` `security` `size: M` `area: media` |
| 5 | `bug` `security` `size: M` `area: api` `area: auth` |
| 4 | `bug` `security` `size: L` `area: api` `area: auth` `help wanted` `needs-design` |
| 3 | `enhancement` `security` `size: S` `area: auth` |

**floxflix-ui**

| # | Labels |
| --- | --- |
| 4 | `enhancement` `size: L` `area: player` `accessibility` `blocked` |
| 3 | `enhancement` `size: M` `area: player` `blocked` |
| 2 | `enhancement` `size: L` `area: player` `blocked` |
| 1 | `enhancement` `security` `size: L` `area: auth` `area: player` `blocked` |

### Two backlog actions worth taking now

1. **Close floxflix #6 after one follow-up.** It is implemented:
   `internal/handlers/videos.go:88,442-468,474-498` opens the upload root with `os.OpenRoot` and
   serves a relative path through `http.ServeFileFS`. The helper path closes the root, but
   `handleStream` and `handleBgImage` open one per request and never call `root.Close()`, leaking a
   directory handle on every segment and image request. Add `defer root.Close()` (or open the root
   once at startup, as the issue originally suggested) before closing #6 as completed.
2. **Do not close #3.** Despite the "Improve token lifetimes" commit, `handleRefreshToken` still
   explicitly does **not** blacklist the presented token (`internal/handlers/auth.go:221-224`). #3
   remains the right place to add rotation and reuse detection.

---

## 3. Backlog hygiene problems found

These are not new features; they are defects in the backlog itself.

1. **Cross-repo references point at the wrong API issues.**
   - UI #2 says "the client half of API #2". API #2 is the closed `JWTAuth` bug; resume is API #31.
   - UI #3 links to `.../issues/32` but calls it "API #3". It should read API #32.
   - Every link uses the old path `elvis-segovia/flixflox` (which 301-redirects) instead of
     `floxflix/floxflix`. Same in `.github/ISSUE_TEMPLATE/config.yml`,
     `.github/ISSUE_TEMPLATE/bug_report.yml`, `feature_request.yml`, `docs/PROPOSED_ISSUES.md` and
     `issues.md`.
2. **Registration trusts a client-supplied role.** `handleRegister` copies `req.Role` into the user
   document (`internal/handlers/auth.go:125-136`). Anyone can `POST /auth/register` with
   `"role":"admin"`. The UI hides the field, which hides the hole without closing it. Tracked as [I](#i-bug-registration-accepts-an-arbitrary-role-from-the-client).
3. **Viewer identity is designed twice.** UI #1 and API #30 describe the same two slices. Whichever
   repository owns the storage decision (client-held uuid vs. viewer-scoped cookie) should be settled
   in API #30 first; UI #1 says so in its Notes, but the dependency is not visible from the labels.
   That is why both carry `needs-design`/`blocked`.
4. **Stale line references.** Both draft files cite commits from before the auth client and Cast page
   were fixed. Do not copy their line numbers into new issues without re-checking against HEAD.
5. **Duplicate drafts.** `issues.md` #9 and `PROPOSED_ISSUES` #5/#7 overlap with each other and with
   the new items below. Open one issue per problem, then delete the draft text.

---

## 4. New issues to open

The bodies below follow the repository issue templates. Titles and label lines are ready to paste.
Unless marked **backend**, the issue belongs in **floxflix-ui**. Items marked **P1** are user-visible
or security-relevant; **P2** is quality work that prevents the next round of regressions.

### A. [Bug]: A direct link to an episode shows "Video not available"

**Labels:** `bug` `size: S` `area: player` · **P1** · refines `issues.md` #1

**What happened?**

Opening an episode URL directly — a bookmark, a refresh, or a shared link — renders the empty state
instead of the player. Clicking through from the show page works, which is why the bug is easy to miss.

**Steps to reproduce**

1. Log in and pick a viewer profile.
2. Open a TV show and click an episode. It plays.
3. Copy the URL (`/web/play/:id/season/:season/episode/:episode`) and open it in a new tab or reload.
4. The page shows "Video not available".

**Expected behavior**

The player loads the season's episode list and starts at the episode in the URL.

**Notes**

`src/pages/web/player/index.tsx:69-79`: when `season` is present the effect only fills `sources`;
`video` stays `null`, so the guard at `:104` (`if (error || !video)`) short-circuits. Clicking from
the show page works by accident because the component instance is reused and `video` survives from
the previous route.

Fetch the show details alongside the episode list when `season` is set (or relax the guard to
`!video && sources.length === 0` and render the hero shell from the season payload). While there,
cover the `getEpisode` failure path: today a missing season leaves the same empty state.

---

### B. [Bug]: Time markers are parsed as `HH:MM:SS` only

**Labels:** `bug` `size: S` `area: player` `needs-design` · **P1**

**What happened?**

`timeToSeconds` splits on `:` and assumes three components
(`src/components/video/videoPlayer.tsx:14-20`). Anything else produces a wrong offset:

| API value | Parsed as | Result |
| --- | --- | --- |
| `00:01:30` | 90 s | correct |
| `01:30` | 1 h 30 min | skip/next fires ~45 min late |
| `90` or `90.5` | 90 h (one component is treated as hours) | never fires |

The API declares `intro_start_time`, `intro_end_time` and `next_episode_time` as bare
`type: string` with no format or validation (API #34). A player that silently misparses a valid value
is worse than one that rejects it.

**Expected behavior**

Parsing accepts `HH:MM:SS`, `MM:SS`, `HH:MM:SS.mmm` and plain seconds, or the API guarantees exactly
one format and the player validates it.

**Notes**

Decide the canonical format in API #34 and update the admin `TimePicker` forms in the same pass
(`src/pages/admin/catalog/forms/movies.tsx:139,160`, `tvShow.tsx:69,257-267`). Until then, add a
unit-tested `parseTimeMarker` that returns `null` for unknown input instead of a plausible-looking
wrong number.

---

### C. [Bug]: Season tabs on the player page do not change the episode list

**Labels:** `bug` `size: XS` `area: player` **P1**

**What happened?**

On a season route (`/web/play/:id/season/2/episode/1`), clicking "Season 3" highlights the tab but the
grid keeps rendering season 2.

**Steps to reproduce**

1. Open an episode from season 1.
2. Click the "Season 2" tab below the player.
3. The active tab changes; the episode cards do not.

**Expected behavior**

The grid lists the selected season, and the first episode links into that season.

**Notes**

`src/pages/web/player/index.tsx:164-181` computes the active tab from `activeSeason` but selects the
rendered season from the URL param:

```tsx
video.seasons[season ? video.seasons.findIndex(s => s.season_number === parseInt(season)) : activeSeason]
```

Clicking a tab only calls `setActiveSeason(index)`. Prefer a single source of truth — either navigate
to the new season URL, or render from `activeSeason` and keep it in sync with the route with a
`useEffect`. Navigating is better: it makes the tab state shareable and survives reload.

---

### D. [Bug]: Row actions in Catalog, Episodes, Genres and Cast do nothing

**Labels:** `bug` `size: M` `area: admin` `area: catalog` · **P1** · replaces `issues.md` #3

**What happened?**

Edit and Delete buttons render with tooltips but have no `onClick`, so nothing happens. Only
Users → Delete is wired up.

Inert buttons:

- `src/pages/admin/catalog/list.tsx:118-134` — movie Edit, every Delete
- `src/pages/admin/catalog/view.tsx:108-115` — episode Delete (Edit already opens the modal)
- `src/pages/admin/genres/list.tsx:67-81` — Edit and Delete
- `src/pages/admin/cast/list.tsx:70-84` — Edit and Delete
- `src/pages/admin/users/list.tsx:98-104` — Edit

**Expected behavior**

Edit opens the corresponding form pre-filled; Delete asks for confirmation like
`UsersList.handleDelete` (`src/pages/admin/users/list.tsx:24-42`) and removes the row. A failed request
shows the API message, not a silent console error.

**Notes**

- `CatalogController` has no `deleteVideo`, `deleteEpisode` or `updateVideo` (`src/controllers/catalogController.ts:27-46`).
  Add them before wiring the buttons.
- The "Edit" route for movies does not exist: `/dashboard/catalog/:vtype/add/:uuid` opens the
  **Add** form and `handleUpload` calls `addEpisode`/`uploadFile` (`src/pages/admin/catalog/create.tsx:159-173,194-196`).
  Editing a movie would create another one. Decide whether edit is a new route or an update mode of
  this one.
- Genres already have a working create modal (`GenreForm`) and a `GenresController.updateGenre`? If
  not, add `updateGenre`/`deleteGenre` alongside the UI work.

---

### E. [Bug]: Next-episode prompt is skipped and cannot be shown again

**Labels:** `bug` `size: M` `area: player` **P1** · merges `issues.md` #6 and #7

**What happened?**

The "Next Episode" button only appears when `Math.floor(currentTime)` is **exactly** equal to the
configured second. `timeupdate` fires roughly four times per second and does not guarantee every whole
second — a seek, a throttled tab or a dropped frame skips it. Once auto-hidden after 10 s it cannot
reappear, because the activity handlers compare against the intro window instead of the next-episode
window.

Separately, `VITE_DEFAULT_NEXT_EPISODE_OFFSET` is documented and shipped but never read, so episodes
without `next_episode_time` get an offset of 0 and never show a prompt.

**Steps to reproduce**

1. Play an episode with `next_episode_time` set.
2. Seek to just before that point.
3. The button usually never appears.
4. When it does, wait 10 s and move the mouse — it stays hidden.

**Expected behavior**

The prompt appears once playback passes the trigger and stays available (or reappears on activity)
until the episode ends. When the episode has no explicit marker, the configured default offset from
the end is used.

**Notes**

- `videoPlayer.tsx:166` uses `===`; use `>=` plus a `shownForItem` flag reset on `playlistitem`.
- `videoPlayer.tsx:191-209` compares `nextButtonRef` visibility against `introStartTimeSeconds` /
  `introEndTimeSeconds`. Use the next-episode window.
- `videoPlayer.tsx:185` removes the button whenever `currentTime <= nextEpisodeOffset`, which fights
  the show logic on any rewind.
- Read the fallback via `env.VITE_DEFAULT_NEXT_EPISODE_OFFSET` and apply it as
  `duration - offset` when `next_episode_time` is empty.

---

### F. [Bug]: Missing artwork renders a broken image because the placeholder fallback is unreachable

**Labels:** `bug` `size: S` `area: player` **P1** · refines `issues.md` #9

**What happened?**

```tsx
src={`${getImageBg(video.bg_image || "")}` || "https://placehold.co/..."}
```

A template literal is always a non-empty string, so `||` never runs. When a title has no artwork the
browser receives an empty `src` and renders a broken-image icon instead of the placeholder.

Affected: `src/components/video/videoCard.tsx:31` and `src/pages/web/player/index.tsx:42`. The
`HeroCard` path (`videoCard.tsx:53`) gets it right because `getImageBg` itself returns `""`.

Separately, the placeholders that *do* render are third-party hotlinks (`placehold.co`, and the
Blender poster default at `videoPlayer.tsx:117`). A LAN-only or air-gapped install hangs on them, and
normal installs leak viewing activity.

**Expected behavior**

A missing image falls back to a bundled local asset in both `<img>` and CSS backgrounds. No request
leaves the deployment to render the UI.

**Notes**

Ship `src/assets/placeholder-poster.png` and `placeholder-thumb.png`, then use one helper:

```ts
const artwork = (path?: string) => path ? `${base}/videos/image/${path}` : placeholderThumb;
```

Use it for cards, hero backgrounds, episode thumbnails and the video.js poster.

---

### G. [Bug]: Catalog hero and "Trending Now" reshuffle on every render, and fetch errors look empty

**Labels:** `bug` `size: S` `area: catalog` **P2** · replaces `issues.md` #12

**What happened?**

- The featured title and the Trending row are chosen with `Math.random()` during render
  (`src/pages/web/movies/index.tsx:44-48`), so they change on every re-render, including a navigation
  back to the page.
- The fetch has no `.catch()` (`src/pages/web/movies/index.tsx:16-22`). A failed request leaves
  `videos` empty and the UI says "Nothing here yet" — indistinguishable from a genuinely empty
  library. It also produces an unhandled rejection.
- `sort(() => Math.random() - 0.5)` is a biased shuffle.

**Expected behavior**

The hero and rows are stable for a given catalog response. A failed request shows an error with a
retry action, not an empty state.

**Notes**

Memoise selection per fetch (`useMemo` keyed on the list), or better, drive Trending from real data
(recently watched / most played). If randomness stays, use Fisher–Yates. Add an `error` state and a
`Retry` button, and keep the empty state for `data.length === 0` only.

---

### H. [Bug]: Catalog forms' Cancel goes to a blank page

**Labels:** `bug` `size: XS` `area: admin` **P2**

**What happened?**

Both catalog forms link Cancel to `${VITE_STREAMAPI_PREFIX_ADMIN}/movies`
(`src/pages/admin/catalog/forms/movies.tsx:242`, `tvShow.tsx:334`), which resolves to
`/dashboard/movies`. That route does not exist; `getChildRoutes` has no match, so the app renders an
empty page. The catalog lives at `/dashboard/catalog/movies` or `/dashboard/catalog/tvshows`.

**Expected behavior**

Cancel returns to the list the user came from, preserving the movie/TV-show distinction.

**Notes**

Pass the destination from `CatalogCreate`, which already knows `vtype` via `resolveVType`, e.g.
`/dashboard/catalog/${vtype}`. Do not rebuild it from an environment variable.

---

### I. [Bug]: Registration accepts an arbitrary role from the client

**Labels:** `bug` `security` `size: S` `area: auth` **P1** · backend

**What happened?**

`handleRegister` reads `req.Role` and writes it to the user document
(`internal/handlers/auth.go:125-136`). The UI hides the field with `initialValues={{ role: 'viewer' }}`,
but the API is public and a direct request can set `"role":"admin"`.

Combined with open registration (backend #5) and the missing authorization middleware (backend #4),
this is a privilege-escalation path that survives any UI-side fix.

**Expected behavior**

Self-registration always creates a non-privileged account. Role is assigned only by an authenticated
admin endpoint, or by the first-run seed.

**Notes**

- Ignore `req.Role` in `handleRegister` (and the UI's hidden field). Keep `Privileges: []string{"read"}`.
- Reconcile the role vocabulary: the API defaults to `user`, the UI sends `viewer`, and
  `AuthProvider` treats only `admin` specially. Pick one set before #4 enforces it.
- Land independently of #5; it is a two-line change and does not need the registration gate.

---

### J. [Security]: Any signed-in user can open the admin dashboard

**Labels:** `security` `size: M` `area: auth` `area: admin` `blocked` **P1** · blocked by backend #4

**What happened?**

`ProtectedRoutes` only checks `isAuthenticated` and ignores `userRole`
(`src/components/authentication/protectedRoutes.tsx:5-24`). The role-based redirect is commented out
(`:18-21`), and `/dashboard` is a sibling of `/web` under the same guard (`src/main.tsx:45-49`). A
viewer account can navigate straight to the catalog administration UI.

Server-side this is only defense in depth: backend #4 is the real fix. Until it lands, the UI should
not advertise admin routes to non-admins, and should not rely on the hidden menu for protection.

**Expected behavior**

A non-admin session that reaches `/dashboard/*` is redirected to the viewer catalog. The dashboard
menu is built from the role, not from a static `menuItems` array.

**Notes**

Add an `AdminRoute` wrapper (or a `role` check inside `ProtectedRoutes`) that branches on
`userRole`. Uncomment and finish the redirect logic rather than deleting it. Do not treat this as a
substitute for backend authz: the UI guard is UX, the middleware is the boundary.

---

### K. [Feature]: Add a CI workflow for lint, typecheck and build

**Labels:** `ci` `enhancement` `size: S` `area: deploy` **P2** · replaces `issues.md` #8

**What problem does this solve?**

The only workflow is `release.yml`, which runs on version tags. `CONTRIBUTING.md` asks contributors to
run `npm run lint` and `npm run build`, but a PR that breaks either can merge.

**Proposed solution**

`.github/workflows/ci.yml` on `push` to `main` and every `pull_request`:

1. `actions/setup-node` with Node 22 (match the Dockerfile).
2. `npm ci`.
3. `npm run lint`.
4. `npx tsc --noEmit`.
5. `npm run build`.

Optionally add a second job that builds the Docker image without pushing, so Dockerfile drift fails in
the PR instead of at release time. Cache `~/.npm` and the Buildx layers.

**Affected area:** Docker / deployment

---

### L. [Feature]: Accessibility pass on the viewer UI

**Labels:** `enhancement` `accessibility` `size: M` `area: player` `area: catalog` **P2** · replaces `issues.md` #10

**What problem does this solve?**

The viewer UI is hard to use with a keyboard or screen reader. The whole `src/` tree has 8
`alt`/`aria-*`/`role` attributes, and `src/index.css` has no focus styles at all.

**Proposed solution**

- Dynamically created skip-intro / next-episode buttons (`videoPlayer.tsx:141-147`): `type="button"`,
  an `aria-label`, and append to the player control bar instead of the root element so they enter the
  tab order. Announce appearance with a live region.
- Carousel arrows (`videoCard.tsx:91-99`) contain only `‹`/`›`; give them `aria-label="Scroll left"` /
  `"Scroll right"`.
- Season tabs (`player/index.tsx:129-139,162-171`): implement `role="tablist"` with arrow-key
  navigation, or use Ant Design `Tabs`.
- Navbar icons (`navbar.tsx:107-108`) are `SearchOutlined` / `BellOutlined` with `cursor: pointer` and
  no handler or accessible name. Either implement them or remove them (see the search draft).
- Add visible `:focus-visible` styles for `.stream-card`, `.stream-season-tab`, `.stream-row-arrow`
  and the player controls in `src/index.css`.
- Verify colour contrast of the hero gradient text and the `.stream-episode-subtitle` muted text.

**Affected area:** Web client / player

---

### M. [Feature]: Remove dead code and leftover scaffolding

**Labels:** `tech-debt` `size: S` `area: admin` `area: player` **P2** · replaces `issues.md` #11

**What problem does this solve?**

Placeholders and copy-paste leftovers make the codebase harder to read and hide real bugs.

**Proposed solution**

- `src/pages/web/series/index.tsx` renders the literal string `hello` and is not exported from
  `src/pages/web/index.tsx`. Delete it or implement it.
- `src/pages/admin/forms/demoForm.tsx` and `modalForm.tsx` are Ant Design demos with hardcoded
  "Demo" options and `console.log` calls.
- `record.type === "tvshow"` branches in Genres and Users tables can never render; those rows have no
  `type` (`genres/list.tsx:56`, `users/list.tsx:87`). Remove them.
- `/logout` is routed to `<ErrorPage />` (`src/main.tsx:53`). Route it to the auth provider's logout or
  delete the route.
- Missing `key` on the privilege tags (`users/list.tsx:69-71`) produces a React warning.
- Backend: `fmt.Printf("relPath: %s", relPath)` in `handleBgImage`
  (`internal/handlers/videos.go:482`) logs every image request. Remove it.
- `SearchTable` uses an invalid grid span `xs={{ span: 32 }}` (`searchTable/index.tsx:27`).

**Affected area:** Other

---

### N. [Feature]: Add automated tests for the parts that keep breaking

**Labels:** `enhancement` `tech-debt` `size: M` `area: player` **P2** · replaces `PROPOSED_ISSUES` #10

**What problem does this solve?**

`package.json` has no test script and no test dependency. The recurring bugs in this backlog — time
parsing, next-episode trigger, placeholder fallback, session refresh — are all pure or
component-local and cheap to test.

**Proposed solution**

- Add Vitest + React Testing Library + `jsdom`.
- Unit-test `timeToSeconds` / the new marker parser with every accepted format and invalid input.
- Unit-test a pure `getNextEpisodeTrigger(duration, marker, fallback)` helper instead of the inline
  `Math.floor` comparison.
- Component-test `Movies`: stable hero across re-renders, error state on a rejected request, empty
  state only for an empty list.
- Component-test `apiClient`: single refresh for concurrent 401s, no refresh loop on `/auth/*`,
  session-expired event on a failed replay.
- Add `npm test -- --run` to the CI workflow in [K](#k-feature-add-a-ci-workflow-for-lint-typecheck-and-build).

**Affected area:** Other

---

### O. [Feature]: Upgrade the frontend toolchain

**Labels:** `dependencies` `tech-debt` `size: M` `area: deploy` **P2**

**What problem does this solve?**

The dependency set is internally inconsistent and some pieces are out of support:

- `vite@^8` with `@vitejs/plugin-react@^1.3` — the plugin major line predates Vite 4.
- `eslint@^8` is end-of-life; `@typescript-eslint@^7` is pinned to it.
- `@types/video.js@^7` does not match `video.js@^8` (which ships its own types).
- React 18 predates the current major, and `react-router-dom@^7` is the only package on a current line.

**Proposed solution**

Do it in one dependency PR, verified by the CI from [K](#k-feature-add-a-ci-workflow-for-lint-typecheck-and-build):

1. Align `@vitejs/plugin-react` with Vite's current major.
2. Move to ESLint 9 + flat config and `typescript-eslint` 8.
3. Drop `@types/video.js` and use the bundled types.
4. Evaluate React 19 after the test harness from [N](#n-feature-add-automated-tests-for-the-parts-that-keep-breaking) exists.
5. Remove the `minimatch` override if the new tree no longer needs it.

**Affected area:** Docker / deployment

---

### Still worth opening, already drafted

These have usable bodies in the existing drafts. Open them when the prerequisite lands; fix the line
references first.

| Draft | Title | Prerequisite |
| --- | --- | --- |
| `PROPOSED_ISSUES` #4 | Page through the whole catalog instead of the first 20 items | — |
| `PROPOSED_ISSUES` #5 | Make the navbar search real | pagination (#4) |
| `PROPOSED_ISSUES` #7 | Uploads that survive navigation and don't restart from zero | — |
| `PROPOSED_ISSUES` #8 | Dashboard home — library overview and live conversion queue | — |
| `issues.md` #6/#7 | Merged into [E](#e-bug-next-episode-prompt-is-skipped-and-cannot-be-shown-again) | — |
| `issues.md` #9 | Merged into [F](#f-bug-missing-artwork-renders-a-broken-image-because-the-placeholder-fallback-is-unreachable) | — |

---

## 5. Existing issue bodies to correct

These are text fixes, not new issues. Edit the bodies in place.

**UI #1** — replace every `elvis-segovia/flixflox` with `floxflix/floxflix` and
`elvis-segovia/flixflox-ui` with `floxflix/floxflix-ui`. Add to the Notes: the picker also drops
`status` and `use_pin` when mapping the API response (`src/pages/web/users/index.tsx:27-32`), so
inactive profiles remain selectable and a lock badge cannot be rendered yet.

**UI #2** — "The client half of API #2" → "The client half of API
[#31](https://github.com/floxflix/floxflix/issues/31)". Keep the #1 dependency.

**UI #3** — "Reads the `completed` flag that API [#3](https://github.com/elvis-segovia/flixflox/issues/32)
exposes" → "Reads the `completed` flag that API
[#32](https://github.com/floxflix/floxflix/issues/32) exposes".

**UI #4** — only the repository path needs updating; the API #33 reference is correct.

**API #30** — update the stale `streamadmin/src/...` path to `floxflix-ui/src/pages/web/users/index.tsx`
and link UI #1 as the client half, so the pair is visible from both sides.

**API #5** — add a note that `handleRegister` also accepts `req.Role`
(`internal/handlers/auth.go:125-136`), cross-linking [I](#i-bug-registration-accepts-an-arbitrary-role-from-the-client).
Either fold that fix into #5 or keep it separate, but do not ship the registration gate while the role
field is still trusted.

**Repository templates and docs** — update the old repository URLs in:

- `.github/ISSUE_TEMPLATE/config.yml` (both contact links)
- `.github/ISSUE_TEMPLATE/bug_report.yml` (backend link)
- `.github/ISSUE_TEMPLATE/feature_request.yml` (backend link)
- `docs/PROPOSED_ISSUES.md` (backend link)
- `issues.md` (references)

---

## 6. Suggested milestones

Use GitHub milestones or a Projects board; the labels above are intentionally priority-free.

| Milestone | Issues | Goal |
| --- | --- | --- |
| **Playback correctness** | A, B, C, E, F, G | The player does what the UI says it does |
| **Admin CRUD** | D, H | Catalog management is usable without the API |
| **Security hardening** | I, J, API #3, #4, #5 | Authz, token rotation, registration |
| **Quality gate** | K, L, M, N, O | CI, tests, accessibility, cleanup |
| **Viewer features** | UI #1–#4, PROPOSED #4/#5/#7/#8 | Identity, resume, watched, subtitles, search |

Dependency chain for the viewer features:

```
API #30 (viewer identity + PIN)
  ├── API #31 (resume) ──┬── API #32 (watched)
  │                      └── UI #2 (Continue Watching)
  ├── UI #1 (viewer context + PIN modal)
  ├── UI #3 (watched markers)  ← API #32
  └── UI #4 (subtitle preference) ← API #33
```

---

## 7. How the labels were applied

The label definitions and per-issue assignments above were applied through the GitHub REST API on
2026-11-17. Nothing else was changed: no issue was closed, reopened, edited or created.

To reproduce or extend the assignment, the payload is one `PUT
/repos/{owner}/{repo}/issues/{number}/labels` per issue with the exact list in the tables in §2.
If you prefer the CLI:

```sh
gh issue edit 13 --repo floxflix/floxflix \
  --add-label bug --add-label 'size: M' \
  --add-label 'area: media' --add-label performance
```

To open the proposed issues, use the GitHub web form with the matching template. Most titles use
`[Bug]:` / `[Feature]:`, which selects the template and applies its default label automatically; add
the rest from the label line in each section. The single `[Security]:` title is deliberate and needs
its labels set by hand.

### Rollback

If the area/modifier labels turn out to be noise, delete them in repository settings. The size labels
and `security` were the only missing pieces on the UI side; the rest are additive and do not change
the meaning of any existing label.
