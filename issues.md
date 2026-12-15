# Draft issues — floxflix-ui

Ready to paste into GitHub. Bugs follow `.github/ISSUE_TEMPLATE/bug_report.yml`, features follow `feature_request.yml`.
Originally drafted against `f360920`; status audited against `v1.1.2` (`aa6a3e1`).

### Resolved since `f360920`
- **#1 [Bug]: Playing an episode shows "Video not available"** — Fixed: `src/pages/web/player/index.tsx` now fetches catalog details and season episodes in separate effects.
- **#2 [Bug]: Cast page is always empty and "Add" leads nowhere** — Fixed: `src/pages/admin/cast/list.tsx` loads cast from `CastController` and uses a modal form (`CastForm`).
- **#3 [Bug]: Edit and Delete buttons do nothing in Catalog, Episodes, Genres and Cast tables** — Fixed in `v1.1.0`: wired edit/delete actions and confirmation modals across Catalog, Episodes, Genres, and Cast.
- **#4 [Bug]: Controllers capture the auth token at construction** — Fixed in `v1.0.3`: all controllers share `createApiClient()` (`src/controllers/apiClient.ts`) using cookie authentication (`withCredentials: true`) and a 401 session-refresh interceptor.
- **#5 [Bug]: AuthProvider fires two authentication checks on every mount** — Fixed in `v1.0.3`: single `useEffect` calling `checkAuthentication`.
- **#12 [Feature]: Keep the catalog hero and "Trending Now" row stable between renders** — Fixed in `v1.1.1`: `featured` and `trending` are memoized with `useMemo` keyed on `[videos]` in `src/pages/web/movies/index.tsx`.

---

## 6. [Bug]: "Next episode" prompt often never appears, and can't come back once hidden

**Area:** Web client / player

**What happened?**
The next-episode button is created only when `Math.floor(currentTime)` is exactly equal to the trigger second. `timeupdate` fires roughly 4x/second but is not guaranteed to land on every whole second — after a seek, in a throttled background tab, or on a dropped frame the second is skipped and the prompt never shows. Once auto-hidden after 10s it also can't reappear, because the `useractive`/`userinactive` handlers test the *intro* window rather than the next-episode window.

**Steps to reproduce**
1. Play an episode that has `next_episode_time` set
2. Seek to just before the end of the episode
3. The "Next Episode" button usually never appears
4. When it does appear, wait 10s for it to hide, then move the mouse — it does not come back

**Expected behavior**
The prompt appears once playback passes the trigger point and stays available (or reappears on user activity) until the episode ends.

**Notes**
`src/components/video/videoPlayer.tsx:113` uses `===` where a `>=` plus an "already shown" flag is needed. `src/components/video/videoPlayer.tsx:138-156`: both handlers compare against `introStartTimeSeconds`/`introEndTimeSeconds` while operating on `nextButtonRef`. Also `src/components/video/videoPlayer.tsx:132` removes the button whenever `currentTime <= nextEpisodeDelay`, which fights the show logic on any rewind.

---

## 7. [Bug]: `VITE_DEFAULT_NEXT_EPISODE_OFFSET` is documented and shipped but never used

**Area:** Web client / player

**What happened?**
The README advertises a configurable next-episode offset, and the variable is present in `.env.example`, `.env.local`, `.env.production`, `src/env.ts` and `src/vite-env.d.ts` — but nothing reads it. The player only uses the per-episode `next_episode_time` returned by the API, so episodes without that field get an offset of `0` instead of the configured default.

**Steps to reproduce**
1. Set `VITE_DEFAULT_NEXT_EPISODE_OFFSET=15`
2. Play an episode whose API record has no `next_episode_time`
3. No next-episode prompt appears at 15s from the end

**Expected behavior**
`env.VITE_DEFAULT_NEXT_EPISODE_OFFSET` is used as the fallback when the episode has no explicit offset.

**Notes**
`src/env.ts:19` defines it; `src/pages/web/player/index.tsx:78` defaults `next_episode_time` to `""`, which `timeToSeconds` turns into `0` (`src/components/video/videoPlayer.tsx:13-19`). Either wire the fallback in or drop the variable from the docs and env files. Best fixed together with #6.

---

## 8. [Feature]: Add a CI workflow for lint, typecheck and build

**Area:** Docker / deployment

**What problem does this solve?**
`.github/workflows/` currently only has a tag-triggered release workflow (`release.yml`), so nothing verifies pull requests or pushes to `main`. `CONTRIBUTING.md` asks contributors to run `npm run lint` and `npm run build`, but a PR that breaks either can still be merged.

**Proposed solution**
A workflow on `push` and `pull_request` that runs `npm ci`, `npm run lint`, `tsc --noEmit` and `npm run build` on Node 22 (matching the Dockerfile). A second job building the Docker image on pushes to `main` would catch Dockerfile drift too.

**Alternatives considered**
Relying on reviewers to run the commands locally, which is what happens today.

---

## 9. [Feature]: Self-host the placeholder images instead of hotlinking third-party services

**Area:** Web client / player

**What problem does this solve?**
A self-hosted install reaches out to the public internet to render its own UI. Missing artwork falls back to `placehold.co`, and the player's default poster points at `peach.blender.org`. On an air-gapped or LAN-only deployment those requests just hang and show broken images, and on a normal deployment they leak viewing activity to third parties.

**Proposed solution**
Ship a local placeholder poster/thumbnail in `src/assets/` and use it for all fallbacks.

**Notes**
`src/components/video/videoPlayer.tsx:66`, `src/components/video/videoCard.tsx:31,53`, `src/pages/web/player/index.tsx:42,118`.

---

## 10. [Feature]: Accessibility pass on the web client

**Area:** Web client / player

**What problem does this solve?**
The viewer-facing UI is hard to use with a keyboard or a screen reader. The whole `src/` tree has only 6 `alt`/`aria-*` attributes.

**Proposed solution**
- Give the dynamically created skip-intro and next-episode buttons `type="button"` and an `aria-label` (`src/components/video/videoPlayer.tsx:86-92`), and append them to the player's control bar so they are in the tab order.
- Give the carousel arrows an accessible name — they currently contain only the `‹` / `›` glyphs (`src/components/video/videoCard.tsx:91-99`).
- Make the season tabs a real tablist with arrow-key navigation (`src/pages/web/player/index.tsx:129-139`).
- Add visible focus styles in `src/index.css` for `.stream-card`, `.stream-season-tab` and the row arrows.

---

## 11. [Feature]: Remove dead code and leftover scaffolding

**Area:** Other

**What problem does this solve?**
Several files are placeholders or copy-paste leftovers, which makes the codebase harder to read for new contributors.

**Proposed solution**
- `src/pages/web/series/index.tsx` renders the literal string `hello` and is not exported from `src/pages/web/index.tsx` — delete it or implement it.
- `src/pages/admin/forms/demoForm.tsx` and `modalForm.tsx` are Ant Design demos with hardcoded "Demo" options.
- The commented-out role redirect in `src/components/authentication/protectedRoutes.tsx:18-21`.
- `/logout` is routed to `<ErrorPage />` (`src/main.tsx:81`).
