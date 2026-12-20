# Changelog

All notable changes to this project are documented in this file.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.2.3] - 2026-12-20

Fixes premature end-of-episode credits skip prompts on shorter files across TV shows and improves credits database selection after an intro numbering conflict.

### Fixed

- **Premature credits skip on shorter files (`Logic.applyShift`).** Auto-fitting credits to file length (`skip_intro_autoshift`) previously shifted `toEnd` credits backwards by up to `120 s` when the playing file was shorter than the database reference duration (`group_duration_ms` / `episodeLength`). Because streaming masters routinely append 10–240 s of extra studio logos and international dubbing cards after credits start, shorter WEB-DL/Blu-ray rips had their skip button pushed 5–120 s back into the closing scene of the episode. Auto-shift now only shifts forward when `duration > ref` (`1.5..120 s`), matching Lampa's own `mapSegment` rule; negative manual per-show shifts continue to work.
- **Stale DB choice on credits after an intro conflict (`Logic.combine`).** When a database is strictly outvoted on `intro` by an independent majority of other databases (for example TVDB vs IMDb/TMDB split-episode numbering offsets), it is now demoted for `recap`, `credits`, and `preview` on the same episode so the winning database's timestamps are preferred instead of being overridden or falsely confirmed by the outvoted database.
- **Amazon WEB-DL intro chapter titles (`Logic.chapterType`).** `CHAPTER_RULES` now recognizes compound opening chapter titles such as `Opening Credits & Title Sequence` and `Intro & Credits`.

### Changed

- Updated the `set_autoshift_d` setting description in `src/05_i18n.js` (and the Known Issues note in `README.md` / `README.ru.md`) to reflect forward-only auto-shift.

### Tested

- Automated unit tests: **177/177** passed locally (`t_core`: 59, `t_runtime`: 83, `t_i18n`: 16, `t_compat`: 4, `t_proxy`: 15) + `node e2e/e2e_segments.js` (96,974 + 87,847 segment checks) + ES5 compatibility check + strict publish privacy scan (`npm run check -- --strict`).
- Playwright browser E2E scenarios run in GitHub Actions CI on push to `main`.
- Not tested on a TV yet.

## [1.2.2] - 2026-12-20

Fixes premature intro and credits skipping caused by cross-database numbering conflicts, unverified IntroHater blanket fallbacks, implausible Aniskip segments, ad-free balancer templates overriding exact anime timestamps, and unflagged file-length drift.

### Added

- Diagnostic reason strings `desc_conflict` (`databases disagree` / `базы расходятся`) and `desc_length_diff` (`different file length` / `другая длина файла`) in `src/05_i18n.js`, shown in the player skip menu and logged when a segment is downgraded from auto-skip.
- Pre-merge segment plausibility filtering (`Logic.filterPlausibleRecords`) and cross-database agreement clustering (`_segmentsAgree`) in `src/20_logic.js`.

### Changed

- **Cross-database consensus and conflict downgrade (`Logic.combine`, `Logic.trustOk`).** When solid community databases (TheIntroDB, IntroDB, IntroHater) disagree on a segment's timing (for example due to TVDB vs IMDb/TMDB split-episode numbering offsets), segments are clustered by start/IoU agreement (`AGREE_START = 12 s`, `AGREE_IOU = 0.5`), IntroDB mirrors exposed through IntroHater are not double-counted, and unresolved conflicts set `conflict: true` so auto-skip downgrades to manual button-only under `low`/`mid`/`high` confidence.
- **Anime and ad-free balancer priority (`Logic.combine`).** Exact duration-matched `Aniskip` timestamps now take priority over unverified ad-free online balancer (`video`) templates when both exist for an anime episode; balancer `video` segments that contradict 2+ agreeing solid databases are flagged as conflicting instead of auto-skipping blindly.
- **Database settle wait (`Controller._decide`).** Auto-skip and countdown now wait up to `DB_SETTLE_WAIT` (`2.5 s`) for in-flight primary database requests before acting on an unverified or single-source `video`/DB segment (skipping the wait for ads and for `video` sources that carry embedded ads).

### Fixed

- **Premature skips from IntroHater blanket fallbacks (`Logic.parseIntroHater`).** Entries marked `seriesSkip: true` are show-wide approximations (often starting at `0:00`) rather than episode-verified timestamps; they are now ignored instead of being treated as `verified: true`.
- **Implausible Aniskip segments and over-merged `op`/`ed` ranges (`Logic.plausible`, `Logic.combineAniskip`).** Credits (`ed`) placed in the first half of an episode, segments whose reference duration ratio falls outside `0.5..1.6`, and `op`+`mixed-op` / `ed`+`mixed-ed` merges exceeding `120 s` are now filtered or kept unmerged before `combine()`.
- **Unflagged file-length drift (`Logic.applyShift`).** Database `intro`/`recap` segments whose reference duration differs from the playing file by more than `20 s` (`15 s` for approximate entries) are flagged with `refDiff: true` and downgraded to manual button-only unless a manual shift is set.
- **Active countdown cancellation (`Controller.recompute`).** Late-arriving database results that move a segment away from `currentTime` or mark it conflicting/untrusted now cancel an already visible countdown or skip button immediately.
- **Edge-case playback bugs:** movies carrying `season: 0, episode: 0` are recognized as movies (`Logic.isSeriesCard`, `Controller._seasonEpisode`); stale `timeupdate` events (`> 60 s` within `500 ms` before `loadeddata`) on episode switches are ignored; webOS `_waitDur` grants 2 extra ticks after `loadeddata` for `video.duration` population; `Logic.gapIntro` tracks running `maxEnd` across overlapping subtitle cues; `Warn.show()` verifies DOM containment before reusing its element; `AudioDet._sample()` stops on seek jumps.

### Tested

- Automated unit tests: **174/174** passed locally (`t_core`: 57, `t_runtime`: 82, `t_i18n`: 16, `t_compat`: 4, `t_proxy`: 15) + `node e2e/e2e_segments.js` (96,974 + 87,847 segment checks) + ES5 compatibility check + strict publish privacy scan (`npm run check -- --strict`).
- Playwright browser E2E scenarios run in GitHub Actions CI on push to `main`.
- Not tested on a TV yet.

## [1.2.1] - 2026-12-09

Deep security, privacy, TV playback reliability and performance fixes from a multi-disciplinary engineering audit, **IntroDB proxy 1.2**, and automated E2E testing in CI.

### Added

- `tools/check-publish.js`: scans for leaked IPv6 addresses (allowing `::1`, `fe80::1` and RFC 3849 `2001:db8::/32`) and exports `scanLine` for unit testing.
- `package-lock.json`, `npm` updates in `.github/dependabot.yml`, and an automated Playwright `e2e` job in `.github/workflows/ci.yml`.
- `src/78_lampa_native.js` (`LampaNative`): dedicated adapter module for Lampa's built-in `data.segments` skip integration, separated from `src/80_controller.js`.

### Changed

- **Security & privacy (`Logic.scrub`):** masks `Authorization: Basic/Bearer` credentials, standalone `Bearer/Basic` tokens, protocol-relative URLs (`//host/…`), and secrets, paths and compressed IPv6 addresses serialized inside JSON strings.
- **Security (`proxy/introdb_proxy.py` v1.2):** sends `X-Content-Type-Options: nosniff` on all responses, rejects non-JSON `2xx` upstream responses (`502`), serves non-JSON upstream error bodies as `text/plain`, validates `Access-Control-Request-Headers` against CRLF/non-token characters, coalesces upstream error responses in singleflight (`_Flight`), bounds worker threads (`BoundedHTTPServer`, 32 threads), suppresses `BrokenPipeError`/`ConnectionResetError` tracebacks on early client disconnects, avoids reverse-DNS lookups in `address_string()`, and handles `SIGTERM`.
- **Security (`e2e/server.js`):** blocks path traversal outside configured roots (`403`), handles malformed percent-encoding (`400`) and invalid `Range` headers (`416`), and scopes static file `Access-Control-Allow-Origin` to `127.0.0.1`.
- **Security (`.github/workflows/`):** pins all GitHub Actions to full 40-character commit SHAs and runs `node tools/check-publish.js --strict` in both `ci.yml` and `pages.yml`.
- **Performance (`Button`, `Subs`, `Logic.parseAss`):** animates the countdown progress bar via GPU-composited `transform: scaleX` (with `-webkit-` prefixes) instead of `50 ms` `style.width` polling; limits subtitle downloads and `parseAss`/`parseSrtVtt` to 2 MB / 15,000 cues without full-file `.split('\n')` allocations.
- **TV reliability (`Loader` / `Controller` / `Store`):** deduplicates duration waiting (`_waitDur`, max 4 s, immediate fallback when `loadeddata` reports `NaN`/`Infinity`); protects `skip3_*` cache from eviction on cold-booting TV boxes before NTP clock sync (`CLOCK_MIN`); caps `boot()` / `waitLampa` polling retries.

### Fixed

- `Controller.reload()` now resets `_skipped`, `_counted`, `_noAuto`, `_waitReady`, `_seek`, `_segLog` and `_dropLogged` so newly added manual marks or cleared caches take effect immediately in the active session.
- `post_credits` handling: applies `autoShift` together with `credits`, ignores skip triggers while playing the post-credits scene itself (`_inPost`), and never rewinds backwards to `post.start`.
- `Anime._pair`: no longer caches a false 12-hour `empty` record when one parallel Aniskip request returns `404` and the other fails with a network/HTTP error.
- `Keys._onKeypad`: resets stuck `_enterDownAt` timestamps when the skip button appears or after 2.5 s so a lost `keyup` does not block the next `OK` press.
- `AudioDet`: keeps `MediaElementAudioSourceNode` wired directly to `destination` (`video.__skipIntroAudio`) with `AnalyserNode` as a side-tap, preventing muted audio or `InvalidStateError` when `<video>` is reused.
- `Loader._fetch`: avoids setting a false `working` diagnostic status for `Aniskip` when ARM finds no anime mapping for an incomplete series card.
- `Stats` & `seekTo`: prevents double-counting statistics after failed auto-seek retries fall back to the manual button, and uses `video.seekable` for `seekTo(-1)` when `video.duration` is `NaN`.
- `sharedFfp` (`window.__lampa_ffp__`): includes `auth` in cache keys and clears cached promises on global `Controller.clearMemory()`.
- Unified `Logic.isSeriesCard` across `Controller._extractMeta` and `Menu.seriesItems`, and updated `SECURITY.md`, `docs/introdb-proxy*.md` and `README*.md` for `v1.2.x`.

### Tested

- Automated unit tests: **160/160** passed on Node.js 18, 22 and 24 (`t_core`: 49, `t_runtime`: 76, `t_i18n`: 16, `t_compat`: 4, `t_proxy`: 15) + ES5 compatibility check + strict publish privacy scan (`npm run check -- --strict`).
- Automated end-to-end tests: all **15/15** Playwright scenarios passed in the Lampa 3.4.4 web build in Chromium in CI.
- Not tested on a TV yet.

## [1.2.0] - 2026-12-07

Security hardening, reliability fixes from a full codebase audit, a separate switch for skipping ads from video sources, and IntroDB proxy 1.1.

### Added

- Settings → Skip Intro → General → **Skip ads** (`skip_intro_type_ad`, enabled by default): allows turning off skipping `ad` segments from video sources independently of intros and credits.
- `Journal.bindFlush()`: flushes the buffered plugin log to `localStorage` immediately on `pagehide` and `visibilitychange` (`hidden`), so the last 3 seconds of logs are not lost when a TV closes the app.
- `Controller.clearMemory([tmdb])`: clears in-memory prefetch and IMDb caches when the user clicks “Clear cache” in Diagnostics or “Clear series cache” in the series menu.
- `proxy/introdb_proxy.py` **v1.1**: singleflight request coalescing for concurrent identical queries, true LRU eviction in `Cache.get()`, `Allow: GET, OPTIONS` header on `405` responses.

### Changed

- **Security (`Torr.auth`):** Basic auth credentials for TorrServer are now sent only when the stream URL matches the configured TorrServer origin/path prefix strictly (including scheme), instead of a substring match.
- **Security (`proxy/introdb_proxy.py`):** HTTP redirects from upstream are blocked (`_NoRedirectHandler`), so `urlopen` cannot follow a 3xx redirect outside `api.introdb.app`.
- **Security (`.github/workflows/`):** `pages.yml` now grants `pages: write` and `id-token: write` only to the `deploy` job; both `ci.yml` and `pages.yml` set `persist-credentials: false` on `actions/checkout`.
- **Privacy (`Logic.scrub`):** unbracketed IPv6 addresses (e.g. `fe80::1`, `2001:db8::1`, full 8-group IPv6) are now masked as `<ip>` without affecting timestamps such as `1:00:32`.
- **IMDb ID validation (`IMDB_RE`):** unified across `src/40_net.js` and `src/80_controller.js` as `/^tt\d{5,10}$/` (matching `introdb_proxy.py`), supporting 9–10 digit IMDb IDs.
- **`proxy/introdb_proxy.py`:** uses `time.monotonic()` instead of `time.time()` for cache TTLs and rate limiting (safe against NTP clock jumps), and caps `429 Retry-After` pauses at 3600 s.
- **Memory limit (`sharedFfp`):** `window.__lampa_ffp__` now caps cached `ffprobe` promises at 40 entries to prevent unbounded memory growth during long TV sessions.
- **Native hand-over mode (`_cachedSegments`):** now applies `autoShift` when a previous episode duration is known (`_lastDuration`).
- **Storage consistency (`Smart._save`):** stores the object directly via `storageSet` like `Series`, `UserMarks` and `Stats`.
- **Docs (`docs/self-hosting.md`, `docs/self-hosting.ru.md`):** added a recommendation to serve `autoskip.js` with `Cache-Control: no-cache` on self-hosted servers.

### Fixed

- **`BackGuard.release(true)`:** sets a `BACK_SWALLOW_MS` timeout to automatically restore `Lampa.Activity.call` when no `popstate` arrives after cancelling a countdown with Back, preventing stale interception from overwriting another screen's Back handler later.
- **`Button.show()`:** verifies that the cached button element is still attached to `document.body` before reusing it, recovering cleanly if Lampa recreates `.player`.

### Tested

- Automated unit tests: **141/141** passed (`t_core`: 44, `t_runtime`: 65, `t_i18n`: 16, `t_compat`: 4, `t_proxy`: 12) + `npm run check -- --strict`.
- Not tested on a TV yet.

## [1.1.1] - 2026-11-04

A **Report for the developer** screen: everything needed to look into a problem, on one screen of large text that can be
photographed with a phone, and a fix for the first episode of a series: a recap from the databases is no longer skipped there.
Tested on a Tanix TX9 (Android TV); checked by the maintainer on an LG OLED TV.

### Added

- Settings → Skip Intro → Diagnostics → **Report for the developer** (right after “Plugin version”). The window (Lampa's own
  `Lampa.Modal`, text 1.35 times larger than the settings) shows:
  - the plugin version, the Lampa version, the platform, the Android or Tizen version, the browser engine and the screen size;
  - the settings changed from the defaults (settings with an address, such as the IntroDB proxy, show only “set”);
  - the state and response time of every source, the timeline marks of the last playback and the statistics;
  - the last 30 lines of the plugin's log.
  Up and Down scroll the window, Back closes it and returns to the settings. Nothing is sent anywhere: the user takes a photo and
  attaches it to an issue. Before a line is shown or stored, addresses (`<url>`), IPv4/IPv6 addresses (`<ip>`), local host names
  (`<host>`), e-mail addresses (`<email>`), video and subtitle file names (`<file>`), paths (`<path>`), keys, tokens and passwords
  (`<hidden>`) and long hashes or IDs (`<hash>`, `<id>`) are replaced; a line is cut at 300 characters. Lampa builds without
  `Lampa.Modal` show the notice “The report window is not available in this Lampa version”.
- The plugin's log is kept between Lampa restarts: the last 40 lines (already cleaned) are stored in `localStorage`
  (`skip_intro_journal`, written at most every 3 s).
- Log lines `Source <name>: <state> <count> (cache)` for every source answer and
  `Segments: intro 7:17–8:51 theintrodb, credits 1:00:32–1:01:40 theintrodb | length 3700 s` whenever the segments of the current
  video change.

### Fixed

- The first episode of the first season (S01E01, not movies): segments marked as a **recap** in TheIntroDB, IntroDB, IntroHater
  or Aniskip are ignored. The first episode has nothing to recap, and such a mark cuts out the start of the story. Found on
  *Naruto* S01E01: right after the intro (0:01–1:42) Aniskip has a recap at 1:42–2:40 and IntroDB at 1:44–3:03, and 1.1.0 skipped
  it. The intro and the credits of that episode, your own marks, the chapters of the file and all other episodes are not changed.
  The log shows `First episode: recap from the databases ignored — aniskip 1:42–2:40, introdb 1:44–3:03` (once per segment).

### Tested

- Unit tests on Node.js 24 (134 tests: 44 + 60 + 16 + 4 + 10; new: two for the report, two for the first episode) and end-to-end tests in the Lampa 3.4.4
  web build in Chromium (132 checks; new: the report opens from the settings, its text is larger than the settings, Down scrolls,
  Back returns to the settings).
- **Tanix TX9** (Android 11, Lampa 3.4.4, WebView Chrome 156): the 1.1.1 file loaded in place of the installed one through the
  WebView developer tools (the server copy was not changed). The report opened from the settings and was readable on a 1080p screen
  capture; Down (sent with `adb`) scrolled it; Back (sent with `adb`) closed it and returned to the settings. The source states and
  the timeline marks of a playback before the restart were shown; the log showed `Plugin v1.1.1 initialized …` and no addresses.
  The first-episode fix: a 5-minute test video was played as *Naruto* S01E01 (the TMDB card, season 1, episode 1, real answers of
  the databases). The log showed `First episode: recap from the databases ignored — introdb 1:44–3:03` and `… — aniskip 1:42–2:40`
  and the segments `intro 0:01–1:42 aniskip`; after the intro skip (to 1:32) the video played on past 3:03 without a jump.
- **LG OLED TV** (webOS 25): checked by the maintainer, no problems found.
- Not tested on Samsung Tizen.

## [1.1.0] - 2026-11-03

An English interface, timestamps from the video source skipped with the plugin's settings, timeline marks on Android TV and
fixes found on a Tanix TX9. Tested on the maintainer's LG OLED65M59LA (webOS 25) and Tanix TX9 (Android TV), see “Tested”.

### Added

- **English interface.** The plugin follows the Lampa language (Settings → Interface → Interface language): Russian for Russian,
  English for every other language. All interface strings are in one table, `src/05_i18n.js` (plural forms included).
- Player menu → “Sources” tells the state of the timeline marks: “Timeline marks: 2”, “none — the video length is unknown”,
  “none — the player timeline was not found” or, in the hand-over mode, “Lampa draws the timeline marks”. It also shows how many
  times the plugin skipped instead of Lampa. The log gets a `[SkipIntro] Timeline marks: …` line whenever the state changes.
- Settings → Skip Intro → Diagnostics → “Timeline marks (last playback)”: who drew the marks and how many, where the timestamps came
  from (for example “timestamps from the video source, by plugin settings”) and the video length. It works without the player menu,
  so no color keys are needed.
- Log lines: `Source segments: …` (what the video source passed), `Video source segments are skipped by the plugin settings (Lampa got none): …`,
  `Lampa's built-in skip cannot work while the video length is unknown (…) — plugin skips to …`, then `Plugin skip worked, position …`
  or `Plugin skip did not work after 3 attempts, …`.

### Changed

- **Timestamps from the video source are skipped by the plugin, with the plugin's settings.** When the source of a video (for example
  an online balancer) passes its own timestamps (`data.segments`), Lampa used to skip them with Lampa's settings and the plugin stayed idle.
  Now the plugin takes them: button or auto-skip, the segment types, the per-series mode and the countdown work as for timestamps from
  the databases. For the built-in player Lampa gets empty segments while the player `start` event is sent (Lampa 3.4.4 reads
  `data.segments` there: [L21269-21315](https://github.com/yumata/lampa/blob/4294a571aad8883116e57d975ad05519f84be13e/app.min.js#L21269-L21315)), so Lampa's own skip button, its “Segment skipped” notice and its marks
  do not appear for such videos; the plugin draws its own marks (ads in yellow, `.skip-intro-mark--ad`). Afterwards `data.segments`
  is restored. External players (Android, Apple TV) are started before this event and get `data.segments` unchanged ([L36148-36254](https://github.com/yumata/lampa/blob/4294a571aad8883116e57d975ad05519f84be13e/app.min.js#L36148-L36254)).
- The plugin takes the same segments Lampa 3.4.4 would skip, including Lampa's adjustment to the real file length when the source gives
  a reference length (`duration_ms`) ([L21359-21563](https://github.com/yumata/lampa/blob/4294a571aad8883116e57d975ad05519f84be13e/app.min.js#L21359-L21563), ported and compared with Lampa's module in the tests).
  Difference: Lampa adjusts once, at `loadeddata`; the plugin adjusts again when the length becomes known.
- How the segments are named: `ad` → “Ad” (button “Skip ad”); a `skip` segment that ends at the end of the file or starts after 70 %
  of its length → credits (the same rule Lampa uses for its “Next episode” button,
  [L22277-22290](https://github.com/yumata/lampa/blob/4294a571aad8883116e57d975ad05519f84be13e/app.min.js#L22277-L22290)); a `skip` segment that starts within max(10 min, 40 % of the length) → intro; anything else → credits.
  While the length is unknown, the reference length is used, or only the 10-minute limit. Ads have no separate switch in the settings.
- Priority: your own marks → timestamps from the video source → MKV chapters → databases. The databases are still queried, for
  the segment types the source does not provide.
- With the per-series mode “Off” nothing skips these timestamps: Lampa gets empty segments and the plugin stays idle.
  A switched-off segment type (for example “Skip intros”) is not skipped either; the other types are.
- With the plugin switched off, with “Pass timestamps to Lampa” switched on, with “Movies: skip credits” switched off (for a movie),
  or for videos that are not an episode or a movie, Lampa skips these timestamps as before.
- **One confident database is enough for auto-skip.** For each segment type the plugin takes the first database by priority
  (TheIntroDB → IntroDB → IntroHater; Aniskip first for anime). When its timestamps did not pass the confidence threshold, the segment
  only got the button, even if another database was sure. On the Tanix TX9, Game of Thrones S01E03 and S01E05 got the button:
  TheIntroDB had the intro with `conf` 0.016 and 0.298, IntroDB had it with `conf` 1 and IntroHater marked it `verified`. Now, if the
  first database does not pass the threshold and another one does:
  - a segment of the first database that lies within the confident segment (± 10 s) stays and counts as confirmed; “Sources” shows
    “Intro 0:07–1:45 (TheIntroDB, confirmed by IntroDB)”. Its timestamps are kept because TheIntroDB gives the reference length
    the credits are fitted to;
  - otherwise the confident database's timestamps are used.
  If no database passes the threshold, the button stays, as before. Your marks, the video source's timestamps and MKV chapters always pass.
- **Credits are fitted to files up to 2 minutes longer or shorter than the database's reference** (was 90 s). When the file is longer
  and the database has credits or a preview that end at the end of the reference, all its credits and previews move by the
  difference, not only that last segment. On the TX9, Iron Man from an online source showed “Skip credits” while the film was still on:
  TheIntroDB has credits 7039–7512 s and 7546–7561 s with a reference of 7561.8 s, the file is 7656 s (94.2 s longer); the real credits
  start at 1:58:54 (checked by the maintainer), and 7039 + 94.2 = 7133.2 s = 1:58:53. When the file is shorter, only the segment at
  the end moves: what is missing may be after the credits (for example no next-episode preview), and moving the credits back would
  cut the end of the episode. Intros are not moved.
- Timeline marks have their own style (`.skip-intro-mark`, the same look as segments in Lampa 3.4.4), so they no longer depend on
  the timeline styles of a particular Lampa build. If the timeline has no `position`, the plugin sets `position: relative` on it.
- If the video reports no finite duration (`NaN` or `Infinity`), the marks use the end of `video.seekable`; skipping is not affected.
- Hand-over mode (“Pass timestamps to Lampa”): Lampa 3.4.4 draws its own marks once, with the duration known at `loadeddata`; if they
  have zero width or no segment styles (not `position: absolute`), the plugin draws the handed-over segments itself.
- Log messages are in English.
- CI also runs on the `next` branch.

### Fixed

- **No timeline marks on Android TV** (known issue of 1.0.0). In the Lampa Android app (Tanix TX9) the segments were not drawn on the
  progress bar; with the own mark style and the `video.seekable` fallback above they are shown there.
- **Timeline marks for timestamps from the video source.** Lampa 3.4.4 draws these marks itself, with `video.duration` known at
  `loadeddata`, and does not redraw them later ([L21638-21664](https://github.com/yumata/lampa/blob/4294a571aad8883116e57d975ad05519f84be13e/app.min.js#L21638-L21664)). In the Android app the length was still unknown at that moment,
  so the marks had zero width. The plugin draws these segments itself.
- **Lampa's built-in skip while the video length is unknown** (with the plugin switched off for the video, or in the hand-over mode).
  Lampa 3.4.4 sets `video.currentTime = Math.min(video.duration, segment end)` ([L25002-25005](https://github.com/yumata/lampa/blob/4294a571aad8883116e57d975ad05519f84be13e/app.min.js#L25002-L25005)). With `NaN` as the length this
  throws `Failed to set the 'currentTime' property … non-finite`, and Lampa does not retry: it has already marked the segment as viewed
  ([L21276-21283](https://github.com/yumata/lampa/blob/4294a571aad8883116e57d975ad05519f84be13e/app.min.js#L21276-L21283)). Where Lampa would skip automatically (its “Intro and other” setting, for ads its ad setting), the plugin now
  jumps to the end of the segment itself, once per segment, shows Lampa's own “Segment skipped” notice and writes the jump to the log.
  If the position does not change, it tries twice more, a second apart.
- **The plugin's own skip while the video length is unknown.** `Lampa.PlayerVideo.to()` in Lampa 3.4.4 also uses
  `Math.min(seconds, video.duration)` and swallows the error, so the jump did not happen. In this case the plugin now sets the position directly.
- **Color keys on the Tanix TX9.** The WebView there reports the red, green, yellow and blue keys with `keyCode` 0 and `key`
  `ColorF0Red` … `ColorF3Blue`; Lampa passes on `keyCode` ([L4308-L4315](https://github.com/yumata/lampa/blob/4294a571aad8883116e57d975ad05519f84be13e/app.min.js#L4308-L4315)), so a color key chosen for the skip menu (or for skip
  or cancel) did nothing. Now, when `keyCode` is 0, the plugin takes the key from its name (UI Events key values): 403 … 406.
- **Auto-skip at the very start of a stream is checked and repeated.** On the Tanix TX9 (HLS from an online source) the log showed
  `Skipped intro to 90 (auto)` before the player started playing, and the video then played from 0:00; the plugin did not check its
  seek and did not try again. Now auto-skip waits until the video has data (`readyState` 2 or more, at most 5 s), and after each of
  its own seeks the plugin checks the position: if the video goes on from where it was, the seek is repeated once a second, up to
  3 attempts; after that the segment gets the button. A position elsewhere (you rewound yourself) is left alone. Log lines:
  `Video not ready yet (readyState …) — auto-skip of … waits`, `Skip did not take effect (position …, readyState …) — retrying, attempt …`,
  `Skip worked, position … (attempt …)`, `Skip did not work after 3 attempts … — button only`.
- **A few seconds of an earlier start no longer make an episode “started”.** Lampa's history of a short earlier start (for example
  4 s, 0 %) switched intro and recap auto-skip to the button. Now Lampa's history has the same limits as the player's timecode: more
  than 15 s or more than 5 %. Lampa itself resumes playback only from more than 10 s ([L29823](https://github.com/yumata/lampa/blob/4294a571aad8883116e57d975ad05519f84be13e/app.min.js#L29823)).
- **Back during the auto-skip countdown no longer closes the player in the Lampa Android app.** The app does not pass the Back key
  to the page; it calls `window.history.back` ([MainActivity.kt L541-548](https://github.com/lampa-app/LAMPA/blob/28d7616f52d969abd6a93d8692b15a8525b36efc/app/src/main/java/top/rootu/lampa/MainActivity.kt#L541-L548)). Lampa then runs the function set by
  `Activity.call`, normally `Controller.back`, and the player closes ([L52070-52081](https://github.com/yumata/lampa/blob/4294a571aad8883116e57d975ad05519f84be13e/app.min.js#L52070-L52081),
  [L53456-53458](https://github.com/yumata/lampa/blob/4294a571aad8883116e57d975ad05519f84be13e/app.min.js#L53456-L53458)). On the Tanix TX9 Back closed the player instead of cancelling the countdown. Now, while the
  countdown is shown, Back cancels it (log line `Auto-skip cancelled by user`); after that Back works as before.

### Tested

- **Tanix TX9** (Android 11, Lampa Android app 1.12.4, Lampa 3.4.4, WebView 84), 2026-11-03: a test plan run over `adb` (remote key
  events) and the WebView console. Auto-skip, button, countdown and Back, “Next episode”, movie credits, per-series modes and offset,
  own marks, cache reset, switched-off segment types, the hand-over mode, the English interface and switching episodes passed; the color
  keys and the Iron Man credits did not and were fixed (above). With the fixes: the blue key arrives as `keyCode 0 ColorF3Blue` and opens
  the skip menu; Iron Man: the credits warning from 7129 s, auto-skip `Skipped credits to 7606.523 (auto)` and
  `Skip worked, position 2:06:47 (attempt 1)`; “Sources” listed the credits 1:58:54–2:06:47 from TheIntroDB, offset +94.523 s,
  confirmed by IntroDB;
  Game of Thrones S01E07 (TheIntroDB `conf` 0.097, IntroDB `conf` 1): `Skipped intro to 110.25 (auto)`; S01E06: credits from IntroDB
  (TheIntroDB's credits to the end of the file have `conf` 0.247 and are not confirmed), `Skip credits at the end of the episode -> to_end (auto)`.
  The color keys were sent with `adb` (`KEYCODE_PROG_BLUE`), not pressed on the remote.
- **LG OLED65M59LA, webOS 25** (Lampa web app served by Lampac): checked by the maintainer on 2026-11-03; no problems found.
- The TX9 build had the same code under a pre-release version number; the 1.1.0 file differs from it only in the version string.
- Unit tests (130; CI runs them on Node.js 18, 22 and 24). End-to-end tests in the Lampa 3.4.4 web build in Chromium (130 checks): timestamps from
  the video source with a known and an unknown video length, per-series mode “Off”, switched-off segment types, an `ad` segment,
  movies with credits switched off, the hand-over mode, a lost seek at the start of a stream (`e2e/e2e_seek.js`), Back in the Android
  app modelled with a `popstate` event (`e2e/e2e_back.js`), the English interface in a real Lampa set to English. The ported segment
  selection matches Lampa's own module in all compared cases, with and without a known length.

### Known issues

- Samsung Tizen has not been tested on a real device.
- Files that differ from the database's reference file (for example with an ad inserted at the start): intros are not moved, only
  the credits near the end are fitted (up to 2 min). Use the per-series offset or your own marks.

## [1.0.0] - 2026-11-01

First public release.

### Added

- Skip button and optional auto-skip for intros, recaps, credits and previews in TV shows; «Пропустить титры» in movies jumps to the end of the credits and keeps a post-credits scene.
- Timestamp sources: TheIntroDB v4, IntroDB, IntroHater, Aniskip (anime: ARM → MyAnimeList, AniList search as a fallback), MKV chapters via TorrServer, your own marks; all sources are queried in parallel and cached per episode.
- Subtitle heuristics (SRT/VTT pauses, OP/ED songs in ASS) and an experimental audio heuristic; their results are offered as a button only.
- Trust threshold for auto-skip, per-show modes and offset, «Следующая серия» at the credits via Lampa's playlist, prefetch of the next episode, timeline marks, a warning 5 s before a segment.
- Implausible timestamps from databases are discarded: an intro or recap starting after max(10 min, 40 % of the file) — for example, IntroDB data for *Iron Man* (tt0371746) contained an "intro" inside the end credits.
- IntroDB in the Lampa Android app through the app's native request (`Lampa.Reguest.native()` → `AndroidJS.httpReq`), so no proxy is needed there.
- Optional IntroDB proxy for TV browsers: `proxy/introdb_proxy.py` (Python 3.7+ standard library only) and a systemd unit.
- Diagnostics in the settings: status and response time of every source, a read-only «Проверить сейчас», plugin version, statistics (skips and time saved).
- Optional CUB sync, optional submissions to Aniskip (off by default, explicit action only), button dimming in HDR via the `adaptive_subs` event, experimental hand-over of timestamps to Lampa's built-in skip.
- Compatibility with old TV engines: ES5 + `Promise`, CSS with `-webkit-` prefixes and without flex `gap`.

### Tested

- Unit tests on Node.js 18 and 24; end-to-end tests in the Lampa 3.4.4 web build in Chromium.
- Manual tests by the maintainer on 2026-11-01 (internal build 3.0.1, same code as 1.0.0):
  - **LG OLED65M59LA, webOS 25** (Lampa web app served by Lampac), IntroDB through `proxy/introdb_proxy.py`: timestamps from IntroDB
    for *Breaking Bad* S01E01 and *House of the Dragon* S02E01, auto-skip, timeline marks, statistics. «Проверить сейчас»: IntroDB answered
    in 109 ms (a single check); TheIntroDB answered 404 and MKV chapters were unavailable (TorrServer without ffprobe) — playback was not affected.
  - **Tanix TX9, Android TV** (Lampa Android app, WebView): IntroDB through the app's native request without a proxy, IntroHater data,
    *Breaking Bad* S01E01; skipping works.

### Known issues

- Android TV (Lampa Android app): segment marks are not drawn on the progress bar, while skipping works. On LG webOS they are drawn.
- Samsung Tizen has not been tested on a real device.

### Notes

- Earlier non-public builds used internal version numbers 3.x (shown as «Skip Intro 3.0.1» in Diagnostics). The public version line
  starts at 1.0.0; settings, statistics and cached timestamps of those builds are kept (same storage keys).
- Self-hosted by IP address: Lampa does not add its cache-busting parameter to such URLs, so add `?v=1.0.0` to the plugin URL.

[Unreleased]: https://github.com/emoorpheus/lampa-skip-intro/compare/v1.2.1...HEAD
[1.2.1]: https://github.com/emoorpheus/lampa-skip-intro/compare/v1.2.0...v1.2.1
[1.2.0]: https://github.com/emoorpheus/lampa-skip-intro/compare/v1.1.1...v1.2.0
[1.1.1]: https://github.com/emoorpheus/lampa-skip-intro/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/emoorpheus/lampa-skip-intro/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/emoorpheus/lampa-skip-intro/releases/tag/v1.0.0
