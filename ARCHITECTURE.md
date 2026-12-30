# Architecture Decisions

## 2026-12-30 — The Firzan page lives here and deploys from git

**Decision.** `firzan/` holds the page of the Firzan app. A second Cloudflare
Pages project, connected to this repository, serves that folder at
https://firzan.alkindi.pt, so a merge to `main` publishes it. The main site's
`_redirects` sends `/firzan` there, so the page has one address.

**Alternatives weighed.**
- *Keep uploading a zip by hand:* rejected; no history, no review, and each
  change needs someone at the dashboard. A direct-upload project can't be
  switched to git later, hence the new project.
- *A GitHub Action that uploads to the old project:* rejected; it needs a
  Cloudflare API token stored in GitHub.
- *Keep the page in the app's repository:* rejected; that repository is
  private, so Cloudflare would need new access to it.
- *Serve it at www.alkindi.pt/firzan:* rejected; the app and the App Store
  listing link to firzan.alkindi.pt.

**Consequences accepted.** Every push to `main` deploys both projects unless
build watch paths limit them.

## 2026-12-29 — The console reports the version and crawler access

**Decision.** On load, `scripts/site.js` prints the site version, whether
search engines may index the page, and whether AI agents may crawl it. The
crawler answers are computed in the browser from the live `robots.txt`, the
page's `X-Robots-Tag` header and its robots meta tag. The version is the
hand-bumped `SITE_VERSION` constant.

**Alternatives weighed.**
- *Hard-code the crawler status:* rejected; it would drift, since Cloudflare
  can change `robots.txt` and headers without a commit.
- *Stamp the commit hash at deploy:* rejected for now; it needs a build
  command, which this repo deliberately avoids.

**Consequences accepted.** Each page load makes two small extra requests.
A firewall rule that blocks bots by identity is invisible to a browser, so
the message reports what crawlers are told, not what the edge enforces. The
version is only as accurate as the bump.

## 2026-08-08 — JS and CSS are served with revalidate-always caching via `_headers`

**Decision.** Returning visitors could run stale JS/CSS against fresh HTML
for up to 4 hours after a deploy — observed live: an old `scripts/site.js`
painted an outdated dictionary, leaving new sections empty and CTAs
invisible. The staleness has two layers: Cloudflare Pages' default asset
caching, and the zone's Browser Cache TTL (4 hours), which rewrites
`max-age` on any response the zone edge caches, silently overriding a
`public, max-age=0` set via `_headers`. A `_headers` file at repo root
therefore sets `scripts/*` and `styles/*` to
`Cache-Control: private, max-age=0, must-revalidate`: `private` keeps the
zone edge from caching the response at all, so the rewrite never applies,
and browsers revalidate on every load. HTML, JS, and CSS then deploy
atomically from the visitor's point of view.

**Alternatives weighed.**
- *Accept the 4-hour window:* rejected; renumbered i18n keys mean stale JS
  renders wrong content, not merely old content.
- *Content-hashed asset filenames:* rejected; requires a build step this
  repo deliberately avoids.
- *Manual version query strings on asset URLs:* rejected; hand-maintained
  cache busting is exactly what already failed once (the
  `DICT_CACHE_VERSION` misses).
- *`public, max-age=0` via `_headers` alone:* attempted first and defeated
  by the zone Browser Cache TTL rewrite described above.
- *Fix at the zone (Browser Cache TTL → "Respect Existing Headers" or a
  Cache Rule):* would allow `public` + edge 304s, but lives in dashboard
  state invisible to this repo; may be adopted later, at which point
  `private` can relax back to `public`.

**Consequences accepted.** JS and CSS lose Cloudflare edge caching entirely
(each conditional request travels to Pages' origin, still usually a 304);
repeat visits lose 4-hour asset caching. A fair trade for a
marketing-critical site deployed straight from `main`.

## 2026-12-29 — Missing files return a real 404

**Decision.** `404.html` exists at repo root. Without it, Cloudflare Pages
treats the site as a single-page app and answers every missing path with
`index.html`, status 200, cached for 4 hours. A picture requested under a
name that is not deployed, for example by a page that was open during a
deploy, was therefore remembered as a broken picture. The founder portrait
also revalidates on every load via `_headers`, and its former names redirect
to the current one.

## 2026-08-08 — Internal docs are kept off production via a `_redirects` manifest

**Decision.** Cloudflare Pages deploys this repository verbatim (no build
step), so every committed file is publicly served at www.alkindi.pt. Internal
files are excluded from production by a `_redirects` file at repo root that
301-redirects them to `/`. `_redirects` is the single authoritative list of
internal paths; any new internal file or directory must be added there in the
same commit that introduces it.

**Alternatives weighed.**
- *Leave them public:* rejected; the repo is public on GitHub anyway, but the
  production domain should serve the site, not the studio's process
  artifacts.
- *Exclude at build time:* rejected; requires introducing a build step, which
  this repo deliberately avoids.
- *`_headers` with `X-Robots-Tag: noindex`:* rejected; hides from search
  engines but still serves the content.
- *Serve 404 instead of redirecting:* not available; Pages `_redirects`
  supports only 3xx and 200 status codes.

**Consequences accepted.** A platform-specific file lives at repo root (same
exception class as the crawler files); the exclusion list is maintained by
hand and silently stops covering files nobody adds to it; requests to the
internal paths return 301 rather than 404, which mildly advertises that the
paths exist.
