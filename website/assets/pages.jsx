/* ============================================================
   Trust Tasks — Page views (Home, Registry, Spec, Categories, About, Contributing, Glossary)
   ============================================================ */

const { useState: useS, useEffect: useE, useMemo: useM, useRef: useR } = React;

/* Version ordering and per-slug collapsing live in assets/routes.js, shared
 * with the registry build (which computes TT_STATS by it) and its link check. */
const { cmpVersion, byVersionDesc } = window.ttRoutes;
const latestPerSlug = window.ttRoutes.latestPerSlug;

/* ============================================================
   Detail on demand (#1145)
   ============================================================ */
/* tasks.generated.js is the registry index only — what the lists, filters,
 * search and counts read. A spec version's full record (schema, parties,
 * classification, error codes, shared schemas used, …) is fetched from
 * /specs/<slug>/<M.N>/detail.json when its page opens, and a shared schema's
 * schema and users from its `detailPath`; scripts/build-registry.mjs writes
 * both.
 *
 * Responses are cached by URL for the life of the page: a settled one in
 * `ttFetched`, so returning to a page renders it at once with no loading
 * state, and an in-flight one in `ttFetching`, so two components asking for
 * the same file share one request. A failure is not cached, so "Try again"
 * refetches. `window.ttFetched` may be supplied before this bundle runs — the
 * website test does, to render pages whose data a server render cannot fetch. */
const ttFetched = window.ttFetched || (window.ttFetched = new Map());
const ttFetching = new Map();
function fetchJson(url) {
  if (ttFetched.has(url)) return Promise.resolve(ttFetched.get(url));
  if (!ttFetching.has(url)) {
    const p = fetch(url, { headers: { "Accept": "application/json" } })
      .then(r => { if (!r.ok) throw new Error(`Failed to load ${url} (HTTP ${r.status})`); return r.json(); })
      .then(v => { ttFetched.set(url, v); return v; })
      .finally(() => { ttFetching.delete(url); });
    ttFetching.set(url, p);
  }
  return ttFetching.get(url);
}

function specDetailPath(t) {
  return `/specs/${t.slug}/${t.version}/detail.json`;
}

/* `{ data, error, retry }` for one JSON file: `data` and `error` both null
 * while it loads. A null `url` loads nothing. */
function useJson(url) {
  const settled = () => (url && ttFetched.has(url) ? ttFetched.get(url) : null);
  const [state, setState] = useS(() => ({ url, data: settled(), error: null }));
  const [attempt, setAttempt] = useS(0);
  useE(() => {
    if (!url) return;
    if (ttFetched.has(url)) { setState({ url, data: ttFetched.get(url), error: null }); return; }
    let cancelled = false;
    setState({ url, data: null, error: null });
    fetchJson(url).then(
      data => { if (!cancelled) setState({ url, data, error: null }); },
      e => { if (!cancelled) setState({ url, data: null, error: e.message }); }
    );
    return () => { cancelled = true; };
  }, [url, attempt]);
  const retry = () => setAttempt(n => n + 1);
  // The render between a url change and its effect must not show the previous file.
  if (state.url !== url) return { data: settled(), error: null, retry };
  return { data: state.data, error: state.error, retry };
}

/* The loading line and the failed-fetch notice the on-demand pages share. */
function FetchPending({ what }) {
  return <p data-tt-loading="" style={{ color: "var(--tt-text-muted)" }}>Loading {what}…</p>;
}
function FetchFailed({ what, error, retry, githubHref }) {
  return (
    <div className="tt-empty" role="alert" data-tt-fetch-error="" style={{ padding: "var(--tt-space-5)", margin: "var(--tt-space-5) 0" }}>
      <b>Couldn't load {what}.</b><br />
      {error}<br />
      <button type="button" className="btn btn--ghost" style={{ marginTop: "var(--tt-space-3)" }} onClick={retry}>Try again</button>
      {githubHref && (
        <> &nbsp; <a href={githubHref} target="_blank" rel="noreferrer">Read it on GitHub →</a></>
      )}
    </div>
  );
}

/* ============================================================
   Markdown helpers — used by SpecPage and (lightly) FrameworkSpecPage
   ============================================================ */
function stripFrontMatter(src) {
  if (!src.startsWith("---")) return src;
  const end = src.indexOf("\n---", 3);
  if (end < 0) return src;
  return src.slice(end + 4).replace(/^\r?\n/, "");
}

/* Render an author string. The convention used in spec front matter is
 *   "Display Name (https://url)"
 * — when that shape matches, the name is anchored to the URL. Plain strings
 * (no URL, or a URL-only entry) are rendered as text. */
function renderAuthor(author, key) {
  if (typeof author !== "string") return null;
  const named = author.match(/^(.+?)\s*\((https?:\/\/[^\s)]+)\)\s*$/);
  if (named) {
    return (
      <a key={key} href={named[2]} target="_blank" rel="noreferrer">
        {named[1].trim()}
      </a>
    );
  }
  const bare = author.match(/^(https?:\/\/\S+)$/);
  if (bare) {
    return (
      <a key={key} href={bare[1]} target="_blank" rel="noreferrer">
        {bare[1]}
      </a>
    );
  }
  return <React.Fragment key={key}>{author}</React.Fragment>;
}

function renderAuthorList(authors) {
  if (!Array.isArray(authors) || authors.length === 0) return null;
  return authors.flatMap((a, i) => {
    const node = renderAuthor(a, `author-${i}`);
    return i === 0 ? [node] : [<React.Fragment key={`sep-${i}`}>, </React.Fragment>, node];
  });
}

/* Condense a knownImplementations URL to something readable in a metadata
 * row. A GitHub repo shows as `org/repo`; anything else keeps its host plus
 * path, minus the scheme and any trailing slash. */
function prettyImplUrl(url) {
  try {
    const u = new URL(url);
    const path = u.pathname.replace(/\/+$/, "");
    if (/(^|\.)github\.com$/.test(u.hostname)) {
      const parts = path.split("/").filter(Boolean);
      if (parts.length >= 2) return `${parts[0]}/${parts[1]}`;
    }
    return u.hostname + path;
  } catch {
    return url;
  }
}

/* `supersededBy` is either a bare `<slug>` — meaning "the latest non-retired
 * version of that slug" — or a `<slug>/<MAJOR.MINOR>` pin (SPEC §7.3 item 11).
 * Resolve to a concrete version so the tombstone links somewhere useful. */
function renderSupersededBy(ref, setRoute) {
  const m = ref.match(/^(.*)\/(\d+\.\d+)$/);
  const slug = m ? m[1] : ref;
  let version = m ? m[2] : null;
  if (!version) {
    const cmpVer = cmpVersion;
    const live = (window.TT_TASKS || []).filter(t => t.slug === slug && t.status !== "retired" && t.status !== "withdrawn");
    if (live.length) version = live.reduce((a, b) => (cmpVer(a.version, b.version) >= 0 ? a : b)).version;
  }
  if (!version) return <code>{ref}</code>;
  return (
    <a
      href={`/spec/${slug}/${version}`}
      onClick={(e) => { e.preventDefault(); setRoute({ name: "spec", slug, version }); window.scrollTo(0, 0); }}
    >{slug} v{version}</a>
  );
}

/* The "a newer version exists" notice (#1155). `task.lifecycle` is computed by
 * scripts/build-registry.mjs with the rule the four libraries use to mark a
 * generated module deprecated: superseded when a later version of the slug is
 * live at an equal or higher maturity, plus retired and withdrawn. A reader
 * arriving from a link or a search gets the same signal a library user gets
 * from their compiler. */
function LifecycleBanner({ task, setRoute }) {
  const lc = task.lifecycle;
  if (!lc || lc.state === "current") return null;
  const succ = lc.successor && /^(.*)\/(\d+\.\d+)$/.exec(lc.successor);
  const link = succ && (
    <a
      href={`/spec/${succ[1]}/${succ[2]}`}
      onClick={(e) => { e.preventDefault(); setRoute({ name: "spec", slug: succ[1], version: succ[2] }); }}
    >{succ[1] === task.slug ? `v${succ[2]}` : `${succ[1]} v${succ[2]}`}</a>
  );
  let text;
  if (lc.state === "superseded") {
    text = <>This version is <b>superseded</b>{link ? <> by {link}</> : null}. Implementations should move to the newer version; the client libraries mark this one deprecated.</>;
  } else if (lc.state === "retired") {
    text = <>This version is <b>retired</b>{link ? <> — use {link} instead</> : null}. It is kept for reference and is withdrawn in a later scheduled batch.</>;
  } else {
    text = <>This version is <b>withdrawn</b>{link ? <> — the current version is {link}</> : null}. It is history: no library generates it, and its schema stays published only so pinned digests still resolve.</>;
  }
  return (
    <div className={`tt-lifecycle tt-lifecycle--${lc.state}`} role="note">
      {text}
    </div>
  );
}

/* ---------- Classification rationales ----------------------
 *
 * `proofRequirement.rationale`, `sideEffects.rationale` and `exposure.rationale`
 * are REQUIRED by the meta-schema, are the most carefully written prose in the
 * registry — an author has to name the irreversible effect, the disclosed
 * material, the threat model — and until now were rendered **nowhere**. They
 * went into `registry.json` for machine consumers and never reached a human
 * reader, which meant the one place the registry explains *why* a task is
 * classified the way it is was invisible on the page that classifies it.
 *
 * The panel sits between the Metadata grid and the spec's own prose, because
 * that is where the question arises: the grid states the levels, this says why,
 * and the prose then assumes you know both.
 */

/* Human-readable summary of a proofRequirement, which is either a single
 * `requirement` covering both variants or a per-variant `{request, response}`
 * pair (SPEC §7.3 item 8). The Metadata row and this panel both use it; reading `.requirement`
 * directly, which renders blank for the per-variant form. */
function proofLevels(pr) {
  if (!pr) return null;
  if (typeof pr.requirement === "string") return pr.requirement;
  const parts = [];
  if (pr.request) parts.push(`request ${pr.request}`);
  if (pr.response) parts.push(`response ${pr.response}`);
  return parts.length ? parts.join(" · ") : null;
}

function ClassificationRow({ label, level, rationale, accent }) {
  if (!level && !rationale) return null;
  return (
    <div style={{ display: "grid", gridTemplateColumns: "minmax(9rem, 12rem) 1fr", gap: "var(--tt-space-4)", padding: "var(--tt-space-4) 0", borderTop: "1px solid var(--tt-border)" }}>
      <div>
        <div style={{ fontFamily: "var(--tt-font-mono)", fontSize: "var(--tt-text-xs)", letterSpacing: "0.06em", textTransform: "uppercase", color: "var(--tt-text-muted)" }}>{label}</div>
        {level && (
          <div style={{ fontFamily: "var(--tt-font-mono)", fontSize: "var(--tt-text-sm)", marginTop: "var(--tt-space-2)", color: accent || "var(--tt-text)" }}>{level}</div>
        )}
      </div>
      <div style={{ color: rationale ? "var(--tt-text)" : "var(--tt-text-muted)" }}>
        {rationale || "No rationale declared."}
      </div>
    </div>
  );
}

const DELIVERY_MEANING = {
  synchronous: "The producer waits for the outcome on the exchange that carried the request.",
  asynchronous: "An intermediary may hold the document on its way, and the outcome arrives as a separate document."
};
const RETRY_CLASS_MEANING = {
  none: "Execution has no durable effect, so a repeat costs nothing.",
  harmless: "A repeat leaves nothing that the first execution did not.",
  duplicating: "A repeat leaves a second artifact, so the consumer honors an idempotencyKey."
};

function ClassificationPanel({ task, setRoute }) {
  const pr = task.proofRequirement;
  const se = task.sideEffects;
  const ex = task.exposure;
  const rt = task.retention;
  const { delivery, retryClass } = task;
  if (!pr && !se && !ex && !rt && !delivery && !retryClass) return null;

  const exposureLevel = ex
    ? [
        `discloses ${ex.discloses}`,
        ex.ingests ? `ingests ${ex.ingests}` : null,
        ex.actsAsSubject ? "acts as subject" : null
      ].filter(Boolean).join(" · ")
    : null;

  return (
    <section style={{ margin: "var(--tt-space-6) 0" }}>
      <h2 id="classification">Why this task is classified as it is</h2>
      <p style={{ color: "var(--tt-text-muted)" }}>
        Each declaration below is <b>descriptive</b>: it states what this task does and what it moves,
        never whether a consumer must obtain consent, approval or a step-up. That decision belongs to
        the consumer's own policy (<SpecRef section="7.3" setRoute={setRoute}>§7.3</SpecRef> item 13).
      </p>
      <div style={{ borderBottom: "1px solid var(--tt-border)" }}>
        <ClassificationRow
          label="Proof"
          level={proofLevels(pr)}
          rationale={pr && pr.rationale}
        />
        <ClassificationRow
          label="Side effects"
          level={se && se.level}
          rationale={se && se.rationale}
          accent={se && se.level === "destructive" ? "var(--tt-coral-text)" : undefined}
        />
        <ClassificationRow
          label="Exposure"
          level={exposureLevel}
          rationale={ex && ex.rationale}
          accent={ex && (ex.discloses === "secret" || ex.actsAsSubject) ? "var(--tt-coral-text)" : undefined}
        />
        {/* Framework 0.5.0 and OPTIONAL, so the row appears only when declared —
            an "undeclared" row on every spec in the registry would be noise, and
            an absent declaration is read as `durable` by consumers regardless. */}
        {rt && (
          <ClassificationRow label="Retention" level={rt.class} rationale={rt.rationale} />
        )}
        {/* Framework 0.8.0, OPTIONAL. Neither carries a rationale in front matter
            (§7.3 items 24 and 25 put it in prose), so say what the value means. */}
        {delivery && (
          <ClassificationRow label="Delivery" level={delivery} rationale={DELIVERY_MEANING[delivery]} />
        )}
        {retryClass && (
          <ClassificationRow label="Retry class" level={retryClass} rationale={RETRY_CLASS_MEANING[retryClass]} />
        )}
      </div>
    </section>
  );
}

/* ---------- SPEC.md cross-references in rendered prose ------
 *
 * A spec's prose links the framework spec 731 times, and until now every one of
 * those links was written relative to the spec's own depth:
 * `../../../../SPEC.md#451-the-ext-extension-member` from a four-segment slug,
 * one fewer `../` from a three-segment one. The count is a function of where the
 * file sits, so moving a spec, adding a slug segment, or copying a paragraph
 * from a neighbour at a different depth silently breaks it — 135 such links
 * across 65 files had drifted that way before anything checked, and they were
 * broken on the live site rather than merely wrong in the repo.
 *
 * The fix is to let a spec write `/SPEC.md#anchor`, which is the same string
 * from every depth. This resolves both forms — the root-relative one and any
 * `../` chain that still exists — onto the SPA's own `/specification` route, so
 * the reader lands on the rendered framework spec at the right heading instead
 * of downloading a raw markdown file, which is what the relative form actually
 * did.
 *
 * Applied to spec and binding prose. The framework spec's own page needs no
 * such rewrite: its cross-references are bare `#anchor` fragments.
 *
 * Every other relative link is handled the same way (#1146): resolved against
 * the prose file's served path — which is what it is written relative to —
 * and mapped onto the site's own routes, so `../../change-role/0.1/spec.md`
 * from acl/grant lands on /spec/acl/change-role/0.1 rather than on
 * /spec/change-role/0.1/spec.md. The mapping is `resolveProseHref` in
 * assets/routes.js, which the build runs over every link to check it. */
let sharedSlugByPathCache = null;
function sharedSlugByPath() {
  if (!sharedSlugByPathCache) {
    sharedSlugByPathCache = new Map((window.TT_SHARED || []).map(r => [r.sourcePath, r.slug]));
  }
  return sharedSlugByPathCache;
}
function rewriteProseLinks(html, prosePath) {
  return window.ttRoutes.rewriteProseLinks(html, prosePath, sharedSlugByPath());
}

/* Internal links inside rendered prose are plain <a href>s in an HTML string,
 * so React's per-link onClick is not available. This delegated handler sends
 * a plain left-click on one that names a client-side route through the SPA
 * router instead of a full page load. */
function onProseClick(e) {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = e.target.closest && e.target.closest("a[href]");
  if (!a || a.target || a.hasAttribute("download")) return;
  const href = a.getAttribute("href");
  if (!href || href.charAt(0) !== "/" || href.indexOf("//") === 0) return;
  const url = new URL(href, location.origin);
  // A fragment on the current page is the browser's job.
  if (url.pathname === location.pathname && url.hash) return;
  if (!window.ttRoutes.isSpaPath(url.pathname) || typeof window.ttNavigate !== "function") return;
  e.preventDefault();
  window.ttNavigate(url.pathname + url.search + url.hash);
}

/* GitHub-style heading slug: strip HTML, strip punctuation (including `.`),
 * collapse whitespace into single hyphens. Matches the anchors that SPEC.md's
 * own cross-references use (e.g. "4.8.1 Precedence..." -> "481-precedence-..."). */
function slugifyHeading(text) {
  return text
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9 \-]+/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/* Walks an already-rendered HTML string, gives every <h2>–<h6> an id, and
 * returns { html, toc: [{id, text}] }. Only <h2> elements are collected into
 * the TOC so sidebars stay shallow; the deeper levels just become anchorable
 * for fragment navigation. */
function injectHeadingIds(html) {
  const toc = [];
  const seen = new Set();
  const out = html.replace(/<h([2-6])(\s[^>]*)?>([\s\S]*?)<\/h\1>/g, (match, level, attrs, inner) => {
    const text = inner.replace(/<[^>]+>/g, "").replace(/&amp;/g, "").trim();
    if (!text) return match;
    let id = slugifyHeading(text);
    if (!id) return match;
    let i = 2;
    while (seen.has(id)) { id = `${slugifyHeading(text)}-${i++}`; }
    seen.add(id);
    if (level === "2") toc.push({ id, text });
    if (attrs && /\bid=/.test(attrs)) return match;
    return `<h${level}${attrs || ""} id="${id}">${inner}</h${level}>`;
  });
  return { html: out, toc };
}

/* ============================================================
   HOME
   ============================================================ */
// Distinct-slug count per category (not per version).
function countSlugsByCategory(tasks) {
  const sets = {};
  for (const t of tasks) (sets[t.category] ||= new Set()).add(t.slug);
  const out = {};
  for (const k in sets) out[k] = sets[k].size;
  return out;
}

// Line-level diff (LCS) between two blocks of text. Returns an array of
// { t: "same" | "add" | "del", text }. Fine for JSON-schema-sized inputs.
function diffLines(aText, bText) {
  const a = aText.split("\n"), b = bText.split("\n");
  const n = a.length, m = b.length;
  const dp = Array.from({ length: n + 1 }, () => new Int32Array(m + 1));
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--)
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const out = [];
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) { out.push({ t: "same", text: a[i] }); i++; j++; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) { out.push({ t: "del", text: a[i++] }); }
    else { out.push({ t: "add", text: b[j++] }); }
  }
  while (i < n) out.push({ t: "del", text: a[i++] });
  while (j < m) out.push({ t: "add", text: b[j++] });
  return out;
}

// Collapse long runs of unchanged lines into a single "gap" marker, keeping
// `ctx` lines of context around each change.
function collapseContext(lines, ctx = 3) {
  const keep = new Array(lines.length).fill(false);
  lines.forEach((l, i) => {
    if (l.t !== "same")
      for (let j = Math.max(0, i - ctx); j <= Math.min(lines.length - 1, i + ctx); j++) keep[j] = true;
  });
  const out = [];
  let gap = 0;
  for (let i = 0; i < lines.length; i++) {
    if (keep[i]) { if (gap > 0) { out.push({ t: "gap", n: gap }); gap = 0; } out.push(lines[i]); }
    else gap++;
  }
  if (gap > 0) out.push({ t: "gap", n: gap });
  return out;
}

const DIFF_ADD = "#0f7b6c", DIFF_DEL = "#c0392b";

// ── Schema $ref resolution, so a diff shows the EFFECTIVE schema (with shared
// definitions inlined) instead of opaque $ref pointers + version-bump noise. ──

// A shared schema loaded by loadResolvedSchema, by its served path.
function loadedSharedSchema(p) {
  return sharedSlugByPath().has(p) && ttFetched.has(p)
    ? { schema: ttFetched.get(p), baseDir: p.replace(/\/[^/]+$/, "") }
    : null;
}
// Normalize a relative $ref path (from a file at baseDir) to an absolute /specs/… path.
function resolveRefPath(baseDir, rel) {
  const st = [];
  for (const p of (baseDir + "/" + rel).split("/")) { if (p === "" || p === ".") continue; if (p === "..") st.pop(); else st.push(p); }
  return "/" + st.join("/");
}
// Deep-inline every $ref (internal + into shared schemas), cycle-guarded, and
// drop the version-only `$id`. Returns a self-contained schema for diffing.
// The shared schemas it reaches must already be fetched (loadResolvedSchema).
function resolveSchema(root, rootBaseDir) {
  function deref(node, doc, base, stack) {
    if (Array.isArray(node)) return node.map(n => deref(n, doc, base, stack));
    if (node && typeof node === "object") {
      if (typeof node.$ref === "string") {
        const [file, frag = ""] = node.$ref.split("#");
        let tdoc = doc, tbase = base;
        if (file !== "") { const hit = loadedSharedSchema(resolveRefPath(base, file)); if (!hit) return { ...node }; tdoc = hit.schema; tbase = hit.baseDir; }
        let def = tdoc;
        for (const seg of frag.split("/").filter(Boolean)) def = def && def[seg.replace(/~1/g, "/").replace(/~0/g, "~")];
        if (def === undefined) return { ...node };
        const key = (file === "" ? base : resolveRefPath(base, file)) + "#" + frag;
        if (stack.has(key)) return { description: "(recursive $ref)" };
        const ns = new Set(stack); ns.add(key);
        const { $ref, ...sib } = node;
        return { ...deref(def, tdoc, tbase, ns), ...deref(sib, doc, base, ns) };
      }
      const out = {};
      for (const [k, v] of Object.entries(node)) out[k] = deref(v, doc, base, stack);
      return out;
    }
    return node;
  }
  const r = deref(root, root, rootBaseDir, new Set());
  if (r && typeof r === "object") delete r.$id;
  return r;
}

/* Fetch the schema served at `url` and every shared schema it reaches by
 * $ref, then resolve it. Only references to registered shared schemas are
 * followed, as resolveSchema inlines only those. */
function loadResolvedSchema(url) {
  const shared = sharedSlugByPath();
  const seen = new Set();
  const visit = (u) => {
    if (seen.has(u)) return Promise.resolve();
    seen.add(u);
    return fetchJson(u).then(doc => {
      const base = u.replace(/\/[^/]+$/, "");
      const next = [];
      (function walk(n) {
        if (Array.isArray(n)) { n.forEach(walk); return; }
        if (!n || typeof n !== "object") return;
        for (const [k, v] of Object.entries(n)) {
          if (k === "$ref" && typeof v === "string") {
            const file = v.split("#")[0];
            const p = file && resolveRefPath(base, file);
            if (p && shared.has(p)) next.push(p);
          } else walk(v);
        }
      })(doc);
      return Promise.all(next.map(visit));
    });
  };
  return visit(url).then(() => resolveSchema(ttFetched.get(url), url.replace(/\/[^/]+$/, "")));
}

/* `{ schema, error }` for loadResolvedSchema(url); both null while loading. */
function useResolvedSchema(url) {
  const [state, setState] = useS({ url: null, schema: null, error: null });
  useE(() => {
    if (!url) return;
    let cancelled = false;
    loadResolvedSchema(url).then(
      schema => { if (!cancelled) setState({ url, schema, error: null }); },
      e => { if (!cancelled) setState({ url, schema: null, error: e.message }); }
    );
    return () => { cancelled = true; };
  }, [url]);
  return state.url === url ? state : { url, schema: null, error: null };
}

/* SchemaDiff between the schemas served at two URLs, fetched when the diff is
 * opened rather than with the page. */
function SchemaVersionDiff({ fromUrl, toUrl, fromVer, toVer, label }) {
  const a = useResolvedSchema(fromVer === toVer ? null : fromUrl);
  const b = useResolvedSchema(fromVer === toVer ? null : toUrl);
  if (fromVer === toVer) return <SchemaDiff before={{}} after={{}} fromVer={fromVer} toVer={toVer} label={label} />;
  const error = a.error || b.error;
  if (error) return <p role="alert" data-tt-fetch-error="" style={{ color: "var(--tt-text-muted)" }}>Couldn't load the schemas to compare: {error}</p>;
  if (!a.schema || !b.schema) return <FetchPending what="the schemas to compare" />;
  return <SchemaDiff before={a.schema} after={b.schema} fromVer={fromVer} toVer={toVer} label={label} />;
}

// A version picker for one side of a diff.
function VersionSelect({ versions, value, onChange }) {
  return (
    <select
      value={value}
      onChange={e => onChange(e.target.value)}
      style={{ fontFamily: "var(--tt-font-mono)", fontSize: "var(--tt-text-sm)", padding: "0.3em 0.6em", border: "1px solid var(--tt-border)", borderRadius: "var(--tt-radius)", background: "var(--tt-surface)", color: "var(--tt-text)" }}
    >
      {versions.map(v => (
        <option key={v.version} value={v.version}>v{v.version}{v.status === "retired" || v.status === "withdrawn" ? ` (${v.status})` : ""}</option>
      ))}
    </select>
  );
}

// Renders a GitHub-style diff of two JSON schemas. `before`/`after` should be
// the fully *resolved* schemas (shared $refs inlined) so the diff shows real
// content, not opaque pointers. Shown on demand from the spec / schema pages.
function SchemaDiff({ before, after, fromVer, toVer, label = "Resolved schema" }) {
  if (before == null || after == null) return null;
  if (fromVer === toVer) {
    return <p style={{ color: "var(--tt-text-muted)" }}>Pick two different versions to compare.</p>;
  }
  const beforeText = JSON.stringify(before, null, 2);
  const afterText = JSON.stringify(after, null, 2);
  const lines = diffLines(beforeText, afterText);
  const adds = lines.filter(l => l.t === "add").length;
  const dels = lines.filter(l => l.t === "del").length;
  if (adds === 0 && dels === 0) {
    return (
      <p style={{ color: "var(--tt-text-muted)" }}>
        The effective schema is identical between v{fromVer} and v{toVer} — only the version pins differ (and any changes live in the prose, error codes, or front matter, not the payload structure).
      </p>
    );
  }
  return (
    <div style={{ marginTop: "var(--tt-space-3)" }}>
      <div style={{ fontFamily: "var(--tt-font-mono)", fontSize: "var(--tt-text-xs)", color: "var(--tt-text-muted)", marginBottom: "var(--tt-space-2)" }}>
        {label} · v{fromVer} → v{toVer} ·{" "}
        <span style={{ color: DIFF_ADD }}>+{adds}</span>{" "}
        <span style={{ color: DIFF_DEL }}>−{dels}</span>
      </div>
      <div style={{ overflow: "auto", maxHeight: "34rem", border: "1px solid var(--tt-border)", borderRadius: "var(--tt-radius)", fontFamily: "var(--tt-font-mono)", fontSize: "var(--tt-text-xs)", lineHeight: 1.6 }}>
        {collapseContext(lines).map((l, idx) => {
          if (l.t === "gap")
            return <div key={idx} style={{ padding: "0.15em 0.9em", color: "var(--tt-text-muted)", background: "var(--tt-surface-elev)" }}>⋯ {l.n} unchanged line{l.n === 1 ? "" : "s"}</div>;
          const bg = l.t === "add" ? "rgba(15,123,108,0.12)" : l.t === "del" ? "rgba(192,57,43,0.12)" : "transparent";
          const sign = l.t === "add" ? "+" : l.t === "del" ? "−" : " ";
          const signColor = l.t === "add" ? DIFF_ADD : l.t === "del" ? DIFF_DEL : "var(--tt-text-muted)";
          return (
            <div key={idx} style={{ padding: "0 0.9em", whiteSpace: "pre", background: bg, color: l.t === "same" ? "var(--tt-text-muted)" : "var(--tt-text)" }}>
              <span style={{ display: "inline-block", width: "1.2em", color: signColor, userSelect: "none" }}>{sign}</span>{l.text}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function HomePage({ tweaks, setRoute }) {
  const stats = window.TT_STATS;
  const [q, setQ] = useS("");
  const [activeCat, setActiveCat] = useS(null);
  const [activeKw, setActiveKw] = useS(null);
  const inputRef = useR(null);

  useE(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // category counts
  const counts = useM(() => countSlugsByCategory(window.TT_TASKS), []);

  // 10 newest specs (by created date, desc)
  const newestSpecs = useM(() => {
    return [...window.TT_TASKS]
      .sort((a, b) => (b.created || "").localeCompare(a.created || ""))
      .slice(0, 10);
  }, []);

  // 10 most-recently-updated specs, excluding ones that haven't been touched since
  // creation (those belong in the "newest" list instead).
  const recentlyUpdatedSpecs = useM(() => {
    return [...window.TT_TASKS]
      .filter(t => t.created && t.updated && t.updated > t.created)
      .sort((a, b) => (b.updated || "").localeCompare(a.updated || ""))
      .slice(0, 10);
  }, []);

  // top keywords across registry
  const topKeywords = useM(() => {
    const kws = {};
    window.TT_TASKS.forEach(t => t.keywords.forEach(k => { kws[k] = (kws[k] || 0) + 1; }));
    return Object.entries(kws).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([k]) => k);
  }, []);

  // filtered preview results
  const results = useM(() => {
    const ql = q.trim().toLowerCase();
    return latestPerSlug(window.TT_TASKS.filter(t => {
      if (activeCat && t.category !== activeCat) return false;
      if (activeKw && !t.keywords.includes(activeKw)) return false;
      if (!ql) return true;
      const hay = (t.title + " " + t.summary + " " + t.keywords.join(" ") + " " + t.slug).toLowerCase();
      return hay.includes(ql);
    }));
  }, [q, activeCat, activeKw]);

  const heroLayout = tweaks.heroLayout || "split";

  return (
    <React.Fragment>
      {/* HERO */}
      <section className={`tt-hero ${heroLayout === "split" ? "tt-hero--split" : "tt-hero--editorial"}`}>
        <div className="container tt-hero__inner">
          <div>
            <span className="eyebrow tt-hero__eyebrow tt-rise tt-rise-1">Trust Over IP · DTGWG · v1.0 draft</span>
            <h1 className="tt-rise tt-rise-2">
              The reference registry of <em style={{ whiteSpace: "nowrap" }}>trust task</em> specifications.
            </h1>
            <p className="tt-hero__lede tt-rise tt-rise-3">
              Trust Tasks are self-contained, transport-agnostic, JSON-based specifications for the verifiable work
              that happens between entities. Part of the verifiable-trust stack alongside&nbsp;
              <a href="https://github.com/OpenVTC/dtg-credentials" target="_blank" rel="noreferrer">DTG Credentials</a>,&nbsp;
              <a href="https://github.com/OpenVTC/verifiable-trust-infrastructure" target="_blank" rel="noreferrer">Verifiable Trust Infrastructure</a>,
              and <a href="https://github.com/OpenVTC/openvtc" target="_blank" rel="noreferrer">OpenVTC</a>.
            </p>

            <div className="tt-rise tt-rise-4" style={{ maxWidth: "640px" }}>
              <label className="tt-search" htmlFor="tt-home-search">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="7" />
                  <path d="m21 21-4.3-4.3" />
                </svg>
                <input
                  id="tt-home-search"
                  ref={inputRef}
                  type="search"
                  placeholder="Search specifications — try “credential”, “consent”, “payment”…"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") setRoute({ name: "registry", q, cat: activeCat, kw: activeKw }); }}
                />
                <kbd>⌘K</kbd>
              </label>

              <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--tt-space-3)", alignItems: "center", marginTop: "var(--tt-space-4)" }}>
                <span style={{ fontFamily: "var(--tt-font-mono)", fontSize: "var(--tt-text-xs)", letterSpacing: "0.06em", textTransform: "uppercase", color: "var(--tt-text-muted)" }}>Categories</span>
                <div className="tt-chips">
                  {window.TT_CATEGORIES.map(c => (
                    <button
                      key={c.id}
                      className="tt-chip"
                      aria-pressed={activeCat === c.id}
                      onClick={() => setActiveCat(activeCat === c.id ? null : c.id)}
                    >
                      <span className="dot" style={{ background: catColor(c.id) }}></span>
                      {c.name}
                      <span className="tt-chip__count">{counts[c.id] || 0}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--tt-space-2)", alignItems: "center", marginTop: "var(--tt-space-3)" }}>
                <span style={{ fontFamily: "var(--tt-font-mono)", fontSize: "var(--tt-text-xs)", letterSpacing: "0.06em", textTransform: "uppercase", color: "var(--tt-text-muted)", marginRight: "0.5em" }}>Keywords</span>
                {topKeywords.map(k => (
                  <button
                    key={k}
                    className="tt-keyword"
                    aria-pressed={activeKw === k}
                    onClick={() => setActiveKw(activeKw === k ? null : k)}
                  >{k}</button>
                ))}
              </div>

              {(q || activeCat || activeKw) && (
                <div style={{ marginTop: "var(--tt-space-5)", paddingTop: "var(--tt-space-4)", borderTop: "1px solid var(--tt-line)" }}>
                  <div style={{ fontFamily: "var(--tt-font-mono)", fontSize: "var(--tt-text-xs)", letterSpacing: "0.06em", textTransform: "uppercase", color: "var(--tt-text-muted)", marginBottom: "var(--tt-space-3)" }}>
                    {results.length} match{results.length === 1 ? "" : "es"}
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: "var(--tt-space-2)" }}>
                    {results.slice(0, 4).map(t => (
                      <a
                        key={t.id}
                        href={`/spec/${t.slug}/${t.version}`}
                        onClick={(e) => { e.preventDefault(); setRoute({ name: "spec", slug: t.slug, version: t.version }); }}
                        style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "var(--tt-space-3)", padding: "var(--tt-space-3) var(--tt-space-4)", background: "var(--tt-surface)", border: "1px solid var(--tt-border)", borderRadius: "var(--tt-radius)", borderBottom: "1px solid var(--tt-border)", textDecoration: "none", color: "inherit" }}
                      >
                        <span style={{ fontFamily: "var(--tt-font-mono)", fontSize: "var(--tt-text-xs)", color: "var(--tt-text-muted)", letterSpacing: "0.06em" }}>v{t.version}</span>
                        <span style={{ flex: 1, fontFamily: "var(--tt-font-display)", fontSize: "var(--tt-text-md)" }}><Highlight text={t.title} query={q} /></span>
                        <TTStatus status={t.status} />
                      </a>
                    ))}
                    {results.length > 4 && (
                      <a href="/registry" onClick={(e) => { e.preventDefault(); setRoute({ name: "registry", q, cat: activeCat, kw: activeKw }); }} style={{ fontFamily: "var(--tt-font-mono)", fontSize: "var(--tt-text-xs)", letterSpacing: "0.06em", textTransform: "uppercase", color: "var(--tt-text-muted)", borderBottom: 0, marginTop: "var(--tt-space-2)" }}>
                        See all {results.length} in the registry →
                      </a>
                    )}
                    {results.length === 0 && <div className="tt-empty" style={{ padding: "var(--tt-space-6) 0" }}>No matches. Try a broader term.</div>}
                  </div>
                </div>
              )}
            </div>
          </div>

          {heroLayout === "split" && (
            <div className="tt-hero__glyph tt-rise tt-rise-3" aria-hidden="true">
              <HeroGlyph />
            </div>
          )}
        </div>
      </section>

      {/* FRAMEWORK SPEC CTA */}
      <section style={{ paddingBlock: "var(--tt-space-6)", borderTop: "1px solid var(--tt-line)", borderBottom: "1px solid var(--tt-line)" }}>
        <div className="container">
          <a
            href="/specification"
            onClick={(e) => { e.preventDefault(); setRoute({ name: "specification" }); }}
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "var(--tt-space-5)",
              padding: "var(--tt-space-5) 0",
              textDecoration: "none",
              color: "inherit",
              borderBottom: 0,
              flexWrap: "wrap",
            }}
          >
            <div style={{ flex: "1 1 auto", minWidth: "240px" }}>
              <span className="eyebrow" style={{ display: "inline-flex", marginBottom: "var(--tt-space-2)" }}>v0.1 framework specification</span>
              <h2 style={{ margin: 0, marginBottom: "var(--tt-space-2)", fontSize: "var(--tt-text-2xl)" }}>Read the framework specification.</h2>
              <p style={{ margin: 0, color: "var(--tt-text-muted)" }}>Document structure, version scheme, namespace, errors, and transport bindings — the contract every individual Trust Task conforms to.</p>
            </div>
            <span style={{ fontFamily: "var(--tt-font-mono)", fontSize: "var(--tt-text-sm)", letterSpacing: "0.06em", textTransform: "uppercase", color: "var(--tt-accent, var(--tt-violet))", whiteSpace: "nowrap" }}>
              Open SPEC.md →
            </span>
          </a>
        </div>
      </section>

      {/* STATS */}
      <section style={{ paddingBlock: "var(--tt-space-7)" }}>
        <div className="container">
          <span className="eyebrow" style={{ marginBottom: "var(--tt-space-4)", display: "inline-flex" }}>Registry at a glance</span>
          <div className="tt-stats" style={{ marginTop: "var(--tt-space-4)" }}>
            <div className="tt-stat">
              <div className="tt-stat__accent" style={{ background: "var(--tt-coral)" }}></div>
              <div className="tt-stat__num"><AnimNumber value={stats.total} /></div>
              <div className="tt-stat__label">Specifications</div>
              <div className="tt-stat__sub">across {stats.categories} categories</div>
            </div>
            <div className="tt-stat">
              <div className="tt-stat__accent" style={{ background: "var(--tt-teal)" }}></div>
              <div className="tt-stat__num"><AnimNumber value={stats.byStatus.standard || 0} /><span className="unit">/ {stats.total}</span></div>
              <div className="tt-stat__label">Standard</div>
              <div className="tt-stat__sub">{stats.byStatus.candidate || 0} candidate · {stats.byStatus.draft || 0} draft</div>
            </div>
            <div className="tt-stat">
              <div className="tt-stat__accent" style={{ background: "var(--tt-violet)" }}></div>
              <div className="tt-stat__num"><AnimNumber value={stats.categories} /></div>
              <div className="tt-stat__label">Categories</div>
              <div className="tt-stat__sub">{window.TT_CATEGORIES.map(c => c.name).join(", ")}</div>
            </div>
            <div className="tt-stat">
              <div className="tt-stat__accent" style={{ background: "var(--tt-amber)" }}></div>
              <div className="tt-stat__num"><AnimNumber value={stats.orgs} /></div>
              <div className="tt-stat__label">Spec owners</div>
            </div>
            <div className="tt-stat">
              <div className="tt-stat__accent" style={{ background: "var(--tt-sky)" }}></div>
              <div className="tt-stat__num" style={{ fontSize: "var(--tt-text-xl)", letterSpacing: "-0.01em" }}>{stats.latest}</div>
              <div className="tt-stat__label">Latest update</div>
              <div className="tt-stat__sub">{stats.latestTitle}</div>
            </div>
          </div>
        </div>
      </section>

      <hr className="protocol-rule container" aria-hidden="true" />

      {/* NEWEST + RECENTLY UPDATED */}
      <section>
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">What's new in the registry</span>
            <h2>Recently added and updated.</h2>
            <p className="lead">The latest activity across the registry. New specifications on the left; ones that have been revised since their initial publication on the right.</p>
          </div>
          <div className="tt-home-lists">
            <div>
              <h3 className="tt-home-list__heading">Newest specifications</h3>
              {newestSpecs.length === 0 ? (
                <p style={{ color: "var(--tt-text-muted)" }}>No specifications have been published yet.</p>
              ) : (
                <ul className="tt-home-list">
                  {newestSpecs.map(t => (
                    <li key={`new-${t.slug}-${t.version}`}>
                      <SpecListRow task={t} dateLabel="Added" dateValue={t.created} setRoute={setRoute} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div>
              <h3 className="tt-home-list__heading">Recently updated</h3>
              {recentlyUpdatedSpecs.length === 0 ? (
                <p style={{ color: "var(--tt-text-muted)" }}>No specifications have been revised since their initial publication.</p>
              ) : (
                <ul className="tt-home-list">
                  {recentlyUpdatedSpecs.map(t => (
                    <li key={`upd-${t.slug}-${t.version}`}>
                      <SpecListRow task={t} dateLabel="Updated" dateValue={t.updated} setRoute={setRoute} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
          <div style={{ marginTop: "var(--tt-space-6)", textAlign: "right" }}>
            <a href="/registry" onClick={(e) => { e.preventDefault(); setRoute({ name: "registry" }); }} className="btn btn--ghost">
              Open the registry →
            </a>
          </div>
        </div>
      </section>
    </React.Fragment>
  );
}

/* ============================================================
   COMPACT SPEC ROW for HomePage's newest / updated lists
   ============================================================ */
function SpecListRow({ task, dateLabel, dateValue, setRoute }) {
  const cat = window.TT_CATEGORIES.find(c => c.id === task.category);
  return (
    <a
      className="tt-home-list__row"
      href={`/spec/${task.slug}/${task.version}`}
      onClick={(e) => { e.preventDefault(); setRoute({ name: "spec", slug: task.slug, version: task.version }); }}
      style={{ "--accent": catColor(task.category) }}
    >
      <span className="tt-home-list__slug">
        <span style={{ fontFamily: "var(--tt-font-mono)", fontSize: "var(--tt-text-xs)", color: "var(--tt-text-muted)" }}>{task.slug}</span>
        <span style={{ fontFamily: "var(--tt-font-mono)", fontSize: "var(--tt-text-xs)", color: "var(--tt-text-muted)", marginLeft: "0.4em" }}>v{task.version}</span>
      </span>
      <span className="tt-home-list__title">{task.title}</span>
      <span className="tt-home-list__cat" style={{ color: catTextColor(task.category) }}>{cat ? cat.name : task.category}</span>
      <span className="tt-home-list__date" title={dateLabel}>{dateValue}</span>
    </a>
  );
}

/* ============================================================
   REGISTRY CARD (shared between Home featured + Registry list)
   ============================================================ */
function RegistryCard({ task, setRoute, query, activeKw, headingLevel = 3 }) {
  // Inside a family group (#1154) the card's title sits one level below the
  // group's heading.
  const H = `h${headingLevel}`;
  return (
    <a
      className="tt-task-card"
      href={`/spec/${task.slug}/${task.version}`}
      onClick={(e) => { e.preventDefault(); setRoute({ name: "spec", slug: task.slug, version: task.version }); }}
      style={{ "--accent": catColor(task.category) }}
    >
      <div>
        <H className="tt-task-card__title"><Highlight text={task.title} query={query} /></H>
        <div style={{ fontFamily: "var(--tt-font-mono)", fontSize: "var(--tt-text-xs)", color: "var(--tt-text-muted)", marginBottom: "var(--tt-space-2)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          <span style={{ opacity: 0.6 }}>https://trusttasks.org</span>/spec/<span style={{ color: "var(--tt-text)" }}>{task.slug}</span>/<span style={{ color: catTextColor(task.category) }}>{task.version}</span>
        </div>
        <p className="tt-task-card__summary"><Highlight text={task.summary} query={query} /></p>
        <div className="tt-task-card__meta">
          <span className="pill" style={{ borderColor: catColor(task.category), color: catTextColor(task.category) }}>
            <span className="dot" style={{ background: catColor(task.category) }}></span>
            {catName(task.category)}
          </span>
          <div className="tt-task-card__keywords">
            {/* Plain tags: the card is one link, so nothing inside it can be a
                control (the old mouse-only toggle carried aria-pressed on a span).
                The registry's filter rail is where a keyword toggles. */}
            {task.keywords.slice(0, 5).map(k => (
              <span key={k} className={`tt-keyword tt-keyword--tag${activeKw === k ? " is-active" : ""}`}>{k}</span>
            ))}
          </div>
        </div>
      </div>
      <div className="tt-task-card__status">
        <TTStatus status={task.status} />
      </div>
    </a>
  );
}

/* ============================================================
   REGISTRY
   ============================================================ */
/* The registry's filters live in the URL — /registry/<cat>?q=&kw=&status= —
 * so a filtered view can be shared, bookmarked and restored by Back (#1154).
 * The page holds no filter state of its own: it reads `route`, and a change
 * replaces the history entry (setRoute with `replace`) rather than pushing
 * one per keystroke. Because the state follows the URL, Back/Forward between
 * category URLs and the nav's "Registry" link both reset the list correctly,
 * which they did not while the page seeded local state once from its props.
 *
 * The search box keeps a local draft so typing stays immediate, and writes it
 * to the URL after a short pause; the result list filters on the URL's value. */
const REGISTRY_PAGE_SIZE = 60;
const STATUS_ORDER = ["standard", "candidate", "draft", "retired", "withdrawn"];
const STATUS_DOT = {
  standard: "var(--tt-teal)", candidate: "var(--tt-amber)", draft: "var(--tt-violet)",
  retired: "var(--tt-text-muted)", withdrawn: "var(--tt-text-muted)",
};

/* Families of related slugs collapse to one row (#1154): `governance` alone is
 * hundreds of cards otherwise. Which slugs form a family, and how many make a
 * group, is `groupFamilies` in routes.js — at least FAMILY_MIN of the listed
 * specifications sharing the family prefix. */
const FAMILY_MIN = 3;

function RegistryFamily({ family, tasks, open, onToggle, setRoute, query, activeKw }) {
  const id = `tt-family-${family.replace(/[^a-z0-9]+/g, "-")}`;
  const cats = [...new Set(tasks.map(t => t.category))];
  const preview = tasks.slice(0, 4).map(t => t.title).join(" · ") + (tasks.length > 4 ? " …" : "");
  return (
    <div className={`tt-family${open ? " is-open" : ""}`} style={{ "--accent": catColor(cats[0]) }}>
      <h3 className="tt-family__heading">
        <button type="button" className="tt-family__toggle" aria-expanded={open} aria-controls={id} onClick={onToggle}>
          <svg className="tt-family__chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
            <path d="m9 6 6 6-6 6" />
          </svg>
          <span className="tt-family__name">{family}/*</span>
          <span className="tt-family__count">{tasks.length} specifications</span>
        </button>
      </h3>
      <div className="tt-family__meta">
        {cats.map(c => (
          <span key={c} className="pill" style={{ borderColor: catColor(c), color: catTextColor(c) }}>
            <span className="dot" style={{ background: catColor(c) }}></span>
            {catName(c)}
          </span>
        ))}
        {!open && <span className="tt-family__preview">{preview}</span>}
      </div>
      <div id={id} className="tt-family__list" hidden={!open}>
        {open && tasks.map(t => (
          <RegistryCard key={t.id} task={t} setRoute={setRoute} query={query} activeKw={activeKw} headingLevel={4} />
        ))}
      </div>
    </div>
  );
}

function RegistryPage({ route, setRoute }) {
  const activeCat = route.cat || null;
  const activeKw = route.kw || null;
  const activeStatus = route.status || null;
  const q = route.q || "";
  const [draft, setDraft] = useS(q);
  const [limit, setLimit] = useS(REGISTRY_PAGE_SIZE);

  const update = (patch) => {
    const next = { name: "registry", cat: activeCat, kw: activeKw, status: activeStatus, q, ...patch };
    setRoute(next, { replace: true });
  };

  // The URL changed from outside the search box (Back, a link, Clear): follow it.
  useE(() => { setDraft(q); }, [q]);
  // Typing: write the draft to the URL after a pause.
  useE(() => {
    if (draft === q) return;
    const t = setTimeout(() => update({ q: draft }), 200);
    return () => clearTimeout(t);
  }, [draft]);
  // Families the reader has opened or closed by hand. Without a search,
  // keyword or status filter every family starts closed; with one, every
  // family left in the list holds a match, so they start open. A toggle
  // flips that default for one family until the filters change.
  // The toggles are kept with the filters they were made under, so a new
  // filter starts every family at its default on its first render.
  const filterKey = JSON.stringify([activeCat, activeKw, activeStatus, q]);
  const [toggles, setToggles] = useS({ key: filterKey, set: new Set() });
  const toggled = toggles.key === filterKey ? toggles.set : new Set();
  const autoOpen = !!(q || activeKw || activeStatus);
  const toggleFamily = (f) => {
    const next = new Set(toggled);
    if (next.has(f)) next.delete(f); else next.add(f);
    setToggles({ key: filterKey, set: next });
  };

  // A new filter starts from the first page of results.
  useE(() => { setLimit(REGISTRY_PAGE_SIZE); }, [activeCat, activeKw, activeStatus, q]);

  const counts = useM(() => countSlugsByCategory(window.TT_TASKS), []);

  const allKeywords = useM(() => {
    const kws = {};
    window.TT_TASKS.forEach(t => t.keywords.forEach(k => { kws[k] = (kws[k] || 0) + 1; }));
    return Object.entries(kws).sort((a, b) => b[1] - a[1]);
  }, []);

  // Only the statuses the registry actually holds: a chip that can never
  // match anything is noise, and one the registry does hold (retired) must
  // be selectable.
  const statuses = useM(() => {
    const present = new Set(window.TT_TASKS.map(t => t.status));
    return [...STATUS_ORDER.filter(s => present.has(s)), ...[...present].filter(s => !STATUS_ORDER.includes(s)).sort()];
  }, []);

  // Lower-cased search text per task, built once rather than per keystroke.
  const haystacks = useM(() => new Map(window.TT_TASKS.map(t => [
    t, (t.title + " " + t.summary + " " + t.keywords.join(" ") + " " + t.slug).toLowerCase()
  ])), []);

  const results = useM(() => {
    const ql = q.trim().toLowerCase();
    const filtered = window.TT_TASKS.filter(t => {
      if (activeCat && t.category !== activeCat) return false;
      if (activeKw && !t.keywords.includes(activeKw)) return false;
      if (activeStatus && t.status !== activeStatus) return false;
      if (!ql) return true;
      return haystacks.get(t).includes(ql);
    });
    // Collapse to one card per slug — the latest non-retired version. Older and
    // retired versions stay reachable from the spec page's version switcher.
    return latestPerSlug(filtered);
  }, [q, activeCat, activeKw, activeStatus]);

  const onClear = () => { setDraft(""); update({ cat: null, kw: null, status: null, q: "" }); };
  const toggleKw = (k) => update({ kw: activeKw === k ? null : k });
  // One row per family of FAMILY_MIN or more listed slugs, one per other slug;
  // "Show more" pages through rows.
  const rows = useM(() => window.ttRoutes.groupFamilies(results, FAMILY_MIN), [results]);
  const shown = rows.slice(0, limit);
  const familyCount = rows.filter(r => r.family).length;

  return (
    <React.Fragment>
      <PageHero
        eyebrow="Registry"
        title="Trust Task Registry"
        lede="Every published Trust Task specification, searchable by category, keyword, and status. Each entry links to its full reference document and JSON schema."
      />

      <section style={{ paddingBlock: "var(--tt-space-7)" }}>
        <div className="container container--wide">
          <label className="tt-search" htmlFor="tt-reg-search" style={{ marginBottom: "var(--tt-space-5)" }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
              <circle cx="11" cy="11" r="7" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <span className="sr-only">Search the registry</span>
            <input
              id="tt-reg-search"
              type="search"
              placeholder="Search the registry…"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
            />
          </label>

          <div className="tt-filter-rail">
            <aside className="tt-filter-rail__side" aria-label="Filters">
              <div className="tt-filter-group">
                <h2 className="tt-filter-group__heading">Category</h2>
                <div className="tt-chips" style={{ flexDirection: "column", alignItems: "flex-start" }}>
                  {window.TT_CATEGORIES.map(c => (
                    <button key={c.id} type="button" className="tt-chip" aria-pressed={activeCat === c.id} onClick={() => update({ cat: activeCat === c.id ? null : c.id })}>
                      <span className="dot" style={{ background: catColor(c.id) }} aria-hidden="true"></span>
                      {c.name}<span className="tt-chip__count">{counts[c.id] || 0}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="tt-filter-group">
                <h2 className="tt-filter-group__heading">Status</h2>
                <div className="tt-chips" style={{ flexDirection: "column", alignItems: "flex-start" }}>
                  {statuses.map(s => (
                    <button key={s} type="button" className="tt-chip" aria-pressed={activeStatus === s} onClick={() => update({ status: activeStatus === s ? null : s })}>
                      <span className="dot" style={{ background: STATUS_DOT[s] || "var(--tt-text-muted)" }} aria-hidden="true"></span>
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              <div className="tt-filter-group">
                <h2 className="tt-filter-group__heading">Keywords</h2>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--tt-space-2)" }}>
                  {allKeywords.slice(0, 18).map(([k]) => (
                    <button key={k} type="button" className="tt-keyword" aria-pressed={activeKw === k} onClick={() => toggleKw(k)}>{k}</button>
                  ))}
                </div>
              </div>
            </aside>

            <div>
              <div className="tt-results-bar">
                <div className="tt-results-bar__count" aria-live="polite">
                  <b>{results.length}</b> of {new Set(window.TT_TASKS.map(t => t.slug)).size} specifications
                  {familyCount > 0 && <>, {familyCount} {familyCount === 1 ? "family" : "families"} grouped</>}
                  {activeCat && <> · category <b>{catName(activeCat)}</b></>}
                  {activeStatus && <> · status <b>{activeStatus}</b></>}
                  {activeKw && <> · keyword <b>{activeKw}</b></>}
                  {q && <> · matching <b>“{q}”</b></>}
                </div>
                {(q || activeCat || activeKw || activeStatus) && (
                  <button type="button" className="tt-clear" onClick={onClear}>Clear filters</button>
                )}
              </div>

              {results.length === 0 ? (
                <div className="tt-empty">No specifications match these filters.</div>
              ) : (
                <React.Fragment>
                  <h2 className="sr-only">Specifications</h2>
                  <div style={{ display: "flex", flexDirection: "column", gap: "var(--tt-space-4)" }}>
                    {shown.map(r => r.family ? (
                      <RegistryFamily
                        key={`family:${r.family}`}
                        family={r.family}
                        tasks={r.tasks}
                        open={autoOpen !== toggled.has(r.family)}
                        onToggle={() => toggleFamily(r.family)}
                        setRoute={setRoute}
                        query={q}
                        activeKw={activeKw}
                      />
                    ) : (
                      <RegistryCard
                        key={r.task.id}
                        task={r.task}
                        setRoute={setRoute}
                        query={q}
                        activeKw={activeKw}
                      />
                    ))}
                  </div>
                  {rows.length > shown.length && (
                    <div className="tt-show-more">
                      <button type="button" className="btn btn--ghost" onClick={() => setLimit(limit + REGISTRY_PAGE_SIZE)}>
                        Show {Math.min(REGISTRY_PAGE_SIZE, rows.length - shown.length)} more ({rows.length - shown.length} not shown)
                      </button>
                    </div>
                  )}
                </React.Fragment>
              )}
            </div>
          </div>
        </div>
      </section>
    </React.Fragment>
  );
}

/* ============================================================
   SHARED SCHEMA HELPERS — used by SpecPage's Uses panel and by SchemaPage
   ============================================================ */

/* Human label for the kind of shared schema. Kept short for chip layout. */
function sharedKindLabel(kind) {
  switch (kind) {
    case "framework":         return "Framework";
    case "method-extension":  return "Method Extension";
    case "shared":            return "Shared";
    default:                  return kind || "Shared";
  }
}

/* Accent color: framework gets neutral, method-extension gets amber, otherwise
   follow the family's category color when one exists. */
function sharedAccent(rec) {
  if (rec.kind === "framework") return "var(--tt-text-muted)";
  if (rec.kind === "method-extension") return "var(--tt-amber, var(--tt-coral))";
  const cat = window.TT_CATEGORIES.find(c => c.id === rec.family);
  return cat ? `var(--tt-${cat.color})` : "var(--tt-navy)";
}
/* The same choice as a text colour (see catTextColor in components.jsx). */
function sharedAccentText(rec) {
  if (rec.kind === "framework") return "var(--tt-text-muted)";
  if (rec.kind === "method-extension") return "var(--tt-amber-text)";
  const cat = window.TT_CATEGORIES.find(c => c.id === rec.family);
  return cat ? `var(--tt-${cat.color}-text)` : "var(--tt-navy)";
}

/* Compact card describing one shared-schema dependency. Clicking navigates
   to /schema/<slug>; the optional def name (when the parent task referenced
   a specific $defs entry) becomes a deep-link fragment. The optional
   `method`/`requirement` props are populated for method-extension entries. */
function SharedChip({ rec, def, occurrences, method, requirement, setRoute }) {
  const accent = sharedAccent(rec);
  const onGo = (e) => {
    e.preventDefault();
    setRoute({ name: "schema", slug: rec.slug, hash: def || undefined });
  };
  const href = `/schema/${rec.slug}${def ? `#${def}` : ""}`;
  return (
    <a
      href={href}
      onClick={onGo}
      style={{
        display: "block",
        padding: "var(--tt-space-4)",
        border: "1px solid var(--tt-border)",
        borderLeft: `3px solid ${accent}`,
        borderRadius: "var(--tt-radius)",
        textDecoration: "none",
        color: "inherit",
        background: "var(--tt-surface)"
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "var(--tt-space-3)", marginBottom: "var(--tt-space-2)" }}>
        <span style={{ fontFamily: "var(--tt-font-mono)", fontSize: "var(--tt-text-xs)", letterSpacing: "0.06em", textTransform: "uppercase", color: "var(--tt-text-muted)" }}>
          {sharedKindLabel(rec.kind)}
          {rec.family && rec.kind !== "framework" ? ` · ${rec.family}` : ""}
        </span>
        {occurrences > 1 && (
          <span style={{ fontFamily: "var(--tt-font-mono)", fontSize: "var(--tt-text-xs)", color: "var(--tt-text-muted)" }}>
            referenced {occurrences}×
          </span>
        )}
      </div>
      <div style={{ fontFamily: "var(--tt-font-display)", fontSize: "var(--tt-text-md)", marginBottom: "var(--tt-space-2)" }}>
        {def ? <code style={{ fontSize: "0.92em" }}>{def}</code> : rec.title}
        {def && <span style={{ color: "var(--tt-text-muted)" }}> — {rec.title}</span>}
      </div>
      {method && (
        <div style={{ fontFamily: "var(--tt-font-mono)", fontSize: "var(--tt-text-xs)", color: "var(--tt-text-muted)", marginBottom: "var(--tt-space-2)" }}>
          when <code>method = "{method}"</code>
          {requirement && requirement !== "OPTIONAL" && (
            <span> · <b style={{ color: "var(--tt-text)" }}>{requirement}</b></span>
          )}
        </div>
      )}
      <div style={{ fontFamily: "var(--tt-font-mono)", fontSize: "var(--tt-text-xs)", color: "var(--tt-text-muted)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
        {rec.schemaId || rec.sourcePath}
      </div>
    </a>
  );
}

/* Render one labeled group of chips. Pulled out so UsesPanel can stack the
 * "From payload schema" and "Method extensions" sections with consistent
 * styling and the unresolved-shared fallback. */
function UsesGroup({ heading, hint, entries, setRoute }) {
  if (!entries || entries.length === 0) return null;
  const catalog = window.TT_SHARED || [];
  return (
    <div style={{ marginBottom: "var(--tt-space-5)" }}>
      <h3 style={{ marginTop: 0, marginBottom: "var(--tt-space-2)", fontSize: "var(--tt-text-md)" }}>{heading}</h3>
      {hint && (
        <p style={{ color: "var(--tt-text-muted)", marginTop: 0, marginBottom: "var(--tt-space-4)", fontSize: "var(--tt-text-sm)" }}>{hint}</p>
      )}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "var(--tt-space-3)" }}>
        {entries.map((u, i) => {
          const rec = catalog.find(s => s.slug === u.schemaSlug);
          if (!rec) {
            return (
              <div key={i} style={{ padding: "var(--tt-space-4)", border: "1px dashed var(--tt-border)", borderRadius: "var(--tt-radius)", color: "var(--tt-text-muted)" }}>
                <code style={{ fontSize: "0.9em" }}>{u.schemaSlug}</code><br />
                <small>shared schema not indexed</small>
              </div>
            );
          }
          return (
            <SharedChip
              key={i}
              rec={rec}
              def={u.def}
              occurrences={u.occurrences}
              method={u.method}
              requirement={u.requirement}
              setRoute={setRoute}
            />
          );
        })}
      </div>
    </div>
  );
}

function UsesPanel({ uses, setRoute }) {
  if (!uses || uses.length === 0) {
    return <p style={{ color: "var(--tt-text-muted)" }}>This task's payload schema has no cross-document references and declares no method extensions — it's self-contained.</p>;
  }
  const refs = uses.filter(u => (u.via || "ref") === "ref");
  const methodExts = uses.filter(u => u.via === "methodExtension");
  return (
    <React.Fragment>
      <UsesGroup
        heading="From payload schema"
        hint="Resolved by walking $ref pointers in this task's payload.schema.json."
        entries={refs}
        setRoute={setRoute}
      />
      <UsesGroup
        heading="Method extensions"
        hint="Vendor-namespaced extension shapes that producers MAY include in the payload's `ext` member when their declared method matches. Declared in the spec's frontmatter."
        entries={methodExts}
        setRoute={setRoute}
      />
    </React.Fragment>
  );
}

/* ============================================================
   SCHEMA PAGE — standalone view for a shared/framework/method-extension schema
   ============================================================ */
function SchemaPage({ slug, setRoute }) {
  const catalog = window.TT_SHARED || [];
  const rec = catalog.find(s => s.slug === slug);
  // The schema and the tasks that use it are fetched (#1145); the catalogue
  // entry in the index is enough for the heading while they load.
  const { data: detail, error: detailError, retry } = useJson(rec ? rec.detailPath : null);
  // Always call the fragment-scroll effect regardless of whether the schema
  // resolves, so hook order is stable across renders (Rules of Hooks).
  useE(() => {
    if (!rec || !detail || !location.hash) return;
    const target = document.getElementById(`def-${location.hash.slice(1)}`);
    if (target) requestAnimationFrame(() => target.scrollIntoView({ block: "start" }));
  }, [slug, !!rec, !!detail]);

  // Version diff state (hooks run unconditionally, before the !rec return).
  const [showDiff, setShowDiff] = useS(false);
  const [diffFrom, setDiffFrom] = useS("");
  const [diffTo, setDiffTo] = useS("");
  const parseV = (sl) => { const m = sl.match(/^(.*)\/(\d+\.\d+)\/(.*)$/); return m ? { base: m[1] + "//" + m[3], ver: m[2] } : null; };
  const selfV = rec ? parseV(rec.slug) : null;
  const schemaVersions = selfV
    ? (window.TT_SHARED || [])
        .map(s => { const p = parseV(s.slug); return p && p.base === selfV.base ? { version: p.ver, slug: s.slug } : null; })
        .filter(Boolean)
        .sort((a, b) => cmpVersion(a.version, b.version))
    : [];
  useE(() => {
    if (!selfV) return;
    const i = schemaVersions.findIndex(v => v.version === selfV.ver);
    setDiffFrom(i > 0 ? schemaVersions[i - 1].version : selfV.ver);
    setDiffTo(selfV.ver);
  }, [slug]);
  const sharedVersionUrl = (ver) => {
    const v = schemaVersions.find(x => x.version === ver);
    const r = v && (window.TT_SHARED || []).find(s => s.slug === v.slug);
    return r ? r.sourcePath : null;
  };

  if (!rec) {
    return (
      <section className="container">
        <div className="tt-empty" style={{ padding: "var(--tt-space-6)", marginTop: "var(--tt-space-6)" }}>
          <h1 className="tt-empty__title">No shared schema matches <code>/schema/{slug}</code>.</h1>
          <div style={{ marginTop: "var(--tt-space-4)" }}>
            <a href="/registry" onClick={(e) => { e.preventDefault(); setRoute({ name: "registry" }); }}>← Back to registry</a>
          </div>
        </div>
      </section>
    );
  }
  const accent = sharedAccent(rec);
  const schemaIdLink = rec.schemaId;
  const githubHref = `https://github.com/trustoverip/dtgwg-trust-tasks-tf/blob/main${rec.sourcePath}`;
  if (!detail) {
    return (
      <section className="container container--wide tt-spec">
        <div>
          <div style={{ marginBottom: "var(--tt-space-4)" }}>
            <span className="tt-spec__num">
              <span style={{ color: sharedAccentText(rec) }}>{sharedKindLabel(rec.kind)}</span>
              {rec.family && rec.kind !== "framework" ? ` · ${rec.family}` : ""}
              {" · "}{rec.slug}
            </span>
          </div>
          <h1 className="tt-spec__title">{rec.title}</h1>
          {rec.description && (
            <p className="lead" style={{ marginBottom: "var(--tt-space-5)" }}>{rec.description}</p>
          )}
          {detailError
            ? <FetchFailed what="this schema" error={detailError} retry={retry} githubHref={githubHref} />
            : <FetchPending what="schema" />}
        </div>
      </section>
    );
  }
  const schema = detail.schema;
  const usedBy = detail.usedBy || [];

  return (
    <section className="container container--wide tt-spec">
      <div>
        <div style={{ marginBottom: "var(--tt-space-4)" }}>
          <span className="tt-spec__num">
            <span style={{ color: sharedAccentText(rec) }}>{sharedKindLabel(rec.kind)}</span>
            {rec.family && rec.kind !== "framework" ? ` · ${rec.family}` : ""}
            {" · "}{rec.slug}
          </span>
        </div>
        <h1 className="tt-spec__title">{rec.title}</h1>
        {rec.description && (
          <p className="lead" style={{ marginBottom: "var(--tt-space-5)" }}>{rec.description}</p>
        )}

        {(() => {
          // Sibling versions of this shared component: same base identity
          // (everything but the MAJOR.MINOR segment), different version.
          const parse = (sl) => { const m = sl.match(/^(.*)\/(\d+\.\d+)\/(.*)$/); return m ? { base: m[1] + "//" + m[3], ver: m[2] } : null; };
          const self = parse(rec.slug);
          if (!self) return null;
          const versions = (window.TT_SHARED || [])
            .map(s => { const p = parse(s.slug); return p && p.base === self.base ? { ver: p.ver, slug: s.slug } : null; })
            .filter(Boolean)
            .sort((a, b) => cmpVersion(b.ver, a.ver));
          if (versions.length < 2) return null;
          return (
            <div style={{ marginBottom: "var(--tt-space-5)", fontFamily: "var(--tt-font-mono)", fontSize: "var(--tt-text-sm)" }}>
              <span style={{ color: "var(--tt-text-muted)", textTransform: "uppercase", letterSpacing: "0.06em", fontSize: "var(--tt-text-xs)", marginRight: "var(--tt-space-3)" }}>Versions</span>
              {versions.map((v, i) => (
                <React.Fragment key={v.ver}>
                  {i > 0 && <span style={{ color: "var(--tt-text-muted)" }}> · </span>}
                  {v.ver === self.ver
                    ? <b>v{v.ver}</b>
                    : <a href={`/schema/${v.slug}`} onClick={(e) => { e.preventDefault(); setRoute({ name: "schema", slug: v.slug }); window.scrollTo(0, 0); }}>v{v.ver}</a>}
                </React.Fragment>
              ))}
            </div>
          );
        })()}

        {schemaIdLink && (
          <div
            className="tt-type-uri"
            style={{
              display: "flex", alignItems: "stretch",
              border: "1px solid var(--tt-border)",
              borderLeft: `3px solid ${accent}`,
              background: "var(--tt-surface-elev)",
              marginBottom: "var(--tt-space-6)",
              fontFamily: "var(--tt-font-mono)",
              fontSize: "var(--tt-text-sm)",
            }}
          >
            <div style={{ padding: "var(--tt-space-3) var(--tt-space-4)", borderRight: "1px solid var(--tt-border)", color: "var(--tt-text-muted)", letterSpacing: "0.06em", fontSize: "var(--tt-text-xs)", textTransform: "uppercase", display: "flex", alignItems: "center" }}>Schema $id</div>
            <code style={{ flex: 1, padding: "var(--tt-space-3) var(--tt-space-4)", overflow: "auto", whiteSpace: "nowrap", color: "var(--tt-text)" }}>{schemaIdLink}</code>
          </div>
        )}

        <h2 id="source">Source</h2>
        <p>
          <code>{rec.sourcePath}</code>
          {" — "}
          <a href={`https://github.com/trustoverip/dtgwg-trust-tasks-tf/blob/main${rec.sourcePath}`} target="_blank" rel="noreferrer">View on GitHub →</a>
        </p>

        {rec.defs.length > 0 && (
          <React.Fragment>
            <h2 id="defs">Definitions</h2>
            <p style={{ color: "var(--tt-text-muted)", marginTop: "calc(-1 * var(--tt-space-3))" }}>
              Each definition can be referenced from a payload schema as
              {" "}<code>{rec.sourcePath.replace("/specs/", "")}#/$defs/&lt;Name&gt;</code>.
            </p>
            <ul style={{ paddingLeft: "var(--tt-space-5)" }}>
              {rec.defs.map(d => (
                <li key={d} id={`def-${d}`}>
                  <code>{d}</code>
                  {schema.$defs && schema.$defs[d] && schema.$defs[d].description && (
                    <span style={{ color: "var(--tt-text-muted)" }}> — {schema.$defs[d].description}</span>
                  )}
                </li>
              ))}
            </ul>
          </React.Fragment>
        )}

        <h2 id="schema">JSON Schema</h2>
        <CodeBlock json={schema} />

        {schemaVersions.length > 1 && (
          <div style={{ marginTop: "var(--tt-space-4)" }}>
            <button
              className="btn btn--ghost"
              aria-expanded={showDiff}
              onClick={() => setShowDiff(!showDiff)}
            >
              {showDiff ? "Hide" : "Compare"} schema versions {showDiff ? "↑" : "↓"}
            </button>
            {showDiff && (
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "var(--tt-space-3)", flexWrap: "wrap", margin: "var(--tt-space-4) 0 var(--tt-space-2)", fontFamily: "var(--tt-font-mono)", fontSize: "var(--tt-text-sm)" }}>
                  <span style={{ color: "var(--tt-text-muted)" }}>Compare</span>
                  <VersionSelect versions={schemaVersions} value={diffFrom} onChange={setDiffFrom} />
                  <span style={{ color: "var(--tt-text-muted)" }}>→</span>
                  <VersionSelect versions={schemaVersions} value={diffTo} onChange={setDiffTo} />
                </div>
                <SchemaVersionDiff fromUrl={sharedVersionUrl(diffFrom)} toUrl={sharedVersionUrl(diffTo)} fromVer={diffFrom} toVer={diffTo} label="Schema" />
              </div>
            )}
          </div>
        )}

        <h2 id="used-by">Used by</h2>
        {usedBy.length === 0 ? (
          <p style={{ color: "var(--tt-text-muted)" }}>
            No payload schema currently references this document via <code>$ref</code>. It is published as a building block for ecosystem use.
          </p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "var(--tt-space-3)" }}>
            {usedBy.map((u, i) => (
              <a
                key={i}
                href={`/spec/${u.slug}/${u.version}`}
                onClick={(e) => { e.preventDefault(); setRoute({ name: "spec", slug: u.slug, version: u.version }); }}
                style={{ padding: "var(--tt-space-4)", border: "1px solid var(--tt-border)", borderRadius: "var(--tt-radius)", display: "flex", justifyContent: "space-between", alignItems: "center", textDecoration: "none", color: "inherit" }}
              >
                <span>
                  <span style={{ fontFamily: "var(--tt-font-mono)", fontSize: "var(--tt-text-xs)", color: "var(--tt-text-muted)", letterSpacing: "0.06em", marginRight: "var(--tt-space-3)" }}>
                    {u.slug} · v{u.version}
                  </span>
                  {u.title}
                  {u.def && (
                    <span style={{ marginLeft: "var(--tt-space-3)", fontFamily: "var(--tt-font-mono)", fontSize: "var(--tt-text-xs)", color: "var(--tt-text-muted)" }}>
                      → <code>{u.def}</code>
                    </span>
                  )}
                  {u.via === "methodExtension" && (
                    <span style={{ marginLeft: "var(--tt-space-3)", fontFamily: "var(--tt-font-mono)", fontSize: "var(--tt-text-xs)", color: "var(--tt-text-muted)" }}>
                      via <code>method = "{u.method}"</code>
                      {u.requirement && u.requirement !== "OPTIONAL" && (
                        <span> · {u.requirement}</span>
                      )}
                    </span>
                  )}
                </span>
                <TTStatus status={u.status} />
              </a>
            ))}
          </div>
        )}

        <div style={{ marginTop: "var(--tt-space-8)", paddingTop: "var(--tt-space-5)", borderTop: "1px solid var(--tt-line)", display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "var(--tt-space-4)" }}>
          <a href="/registry" onClick={(e) => { e.preventDefault(); setRoute({ name: "registry" }); }} className="btn btn--ghost">← Back to registry</a>
          <a href={`https://github.com/trustoverip/dtgwg-trust-tasks-tf/blob/main${rec.sourcePath}`} target="_blank" rel="noreferrer" className="btn btn--ghost">Edit on GitHub →</a>
        </div>
      </div>

      <nav className="tt-spec__sidebar" aria-label="On this page">
        <div className="tt-toc-title">On this page</div>
        <ol className="tt-toc">
          {[
            { id: "source", text: "Source" },
            ...(rec.defs.length > 0 ? [{ id: "defs", text: "Definitions" }] : []),
            { id: "schema", text: "JSON Schema" },
            { id: "used-by", text: "Used by" }
          ].map(({ id: sid, text }) => (
            <li key={sid}><a href={`#${sid}`}>{text}</a></li>
          ))}
        </ol>
      </nav>
    </section>
  );
}

/* ============================================================
   SCHEMAS INDEX PAGE — browse every shared/framework schema
   ============================================================ */
function SchemasIndexPage({ setRoute }) {
  const catalog = window.TT_SHARED || [];
  // Group by kind so the framework primitives sit at the top, then family-shared,
  // then method extensions. Within each group, alphabetize by slug.
  const groups = [
    { id: "framework",         label: "Framework primitives",  desc: "Reusable $defs cross-referenced by every Trust Task specification." },
    { id: "shared",            label: "Family-shared schemas", desc: "Per-category shared $defs (e.g. did-management, acl, auth) referenced by every task in that family." },
    { id: "method-extension",  label: "Method extensions",     desc: "Optional vendor-namespaced extension shapes (e.g. did:webvh) that producers MAY include via the ext member." }
  ];
  return (
    <React.Fragment>
      <PageHero
        eyebrow="Shared schemas"
        title="Reusable building blocks"
        lede="Trust Task payload schemas don't duplicate common shapes — they reference these documents via $ref. Each shared schema is independently versioned and citable."
      />
      <section className="container">
        {groups.map(g => {
          // Collapse to one card per shared component — the latest version.
          // Older versions stay reachable from the detail page's version switcher.
          const parseV = (sl) => { const m = sl.match(/^(.*)\/(\d+\.\d+)\/(.*)$/); return m ? { base: m[1] + "//" + m[3], ver: m[2] } : { base: sl, ver: "0.0" }; };
          const cmpV = cmpVersion;
          const byBase = new Map();
          for (const s of catalog.filter(x => x.kind === g.id)) {
            const p = parseV(s.slug), prev = byBase.get(p.base);
            if (!prev || cmpV(p.ver, parseV(prev.slug).ver) > 0) byBase.set(p.base, s);
          }
          const items = [...byBase.values()].sort((a, b) => (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0));
          if (items.length === 0) return null;
          return (
            <div key={g.id} style={{ marginBottom: "var(--tt-space-7)" }}>
              <h2 style={{ marginBottom: "var(--tt-space-2)" }}>{g.label}</h2>
              <p style={{ color: "var(--tt-text-muted)", marginTop: 0, marginBottom: "var(--tt-space-5)" }}>{g.desc}</p>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(440px, 1fr))", gap: "var(--tt-space-4)" }}>
                {items.map(rec => {
                  const refs = rec.usedByCount || 0;
                  return (
                    <a
                      key={rec.slug}
                      href={`/schema/${rec.slug}`}
                      onClick={(e) => { e.preventDefault(); setRoute({ name: "schema", slug: rec.slug }); }}
                      style={{
                        padding: "var(--tt-space-4)",
                        border: "1px solid var(--tt-border)",
                        borderLeft: `3px solid ${sharedAccent(rec)}`,
                        borderRadius: "var(--tt-radius)",
                        textDecoration: "none",
                        color: "inherit",
                        background: "var(--tt-surface)"
                      }}
                    >
                      <div style={{ fontFamily: "var(--tt-font-mono)", fontSize: "var(--tt-text-xs)", color: "var(--tt-text-muted)", letterSpacing: "0.06em", textTransform: "uppercase", marginBottom: "var(--tt-space-2)" }}>
                        {rec.family || sharedKindLabel(rec.kind)}
                      </div>
                      <div style={{ fontFamily: "var(--tt-font-display)", fontSize: "var(--tt-text-md)", marginBottom: "var(--tt-space-2)" }}>{rec.title}</div>
                      <div style={{ fontFamily: "var(--tt-font-mono)", fontSize: "var(--tt-text-xs)", color: "var(--tt-text-muted)", marginBottom: "var(--tt-space-2)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {rec.slug}
                      </div>
                      <div style={{ display: "flex", gap: "var(--tt-space-3)", flexWrap: "wrap", fontFamily: "var(--tt-font-mono)", fontSize: "var(--tt-text-xs)", color: "var(--tt-text-muted)" }}>
                        {rec.defs.length > 0 && <span>{rec.defs.length} def{rec.defs.length === 1 ? "" : "s"}</span>}
                        <span>{refs} task{refs === 1 ? "" : "s"} reference{refs === 1 ? "s" : ""} this</span>
                      </div>
                    </a>
                  );
                })}
              </div>
            </div>
          );
        })}
      </section>
    </React.Fragment>
  );
}

/* ============================================================
   SPEC PAGE
   ============================================================ */
/* Resolve the route to a registered task, or say so.

   Strict lookup, for the reason BindingSpecPage gives. The previous
   `|| window.TT_TASKS[0]` fallback rendered the first entry in the registry —
   `acl/change-role`, since the build sorts by slug — under whatever was asked
   for, and did so silently: an unregistered slug (`/spec/kyc-handoff/1.0`, the
   illustrative slug SPEC.md used to carry) or a known slug at a version that
   does not exist both returned a complete, confident page for a task the
   reader never asked for, down to a Type URI box naming it.

   The lookup lives in this wrapper, which uses no hooks, so a route that stops
   resolving — back/forward onto a stale URL — unmounts SpecDetail instead of
   changing the hook count of a mounted one.

   The lookup is over the registry index; SpecLoader then fetches the
   version's full record (#1145). */
function SpecPage({ slug, version, id, setRoute }) {
  const all = window.TT_TASKS || [];
  // A versionless /spec/<slug> resolves to the latest registered version: the
  // registry build sorts each slug's versions newest-first.
  const task = (slug && all.find(t => t.slug === slug && (!version || t.version === version)))
            || (id && all.find(t => t.id === id));
  if (!task) {
    return <SpecNotFound slug={slug} version={version} id={id} registered={all} setRoute={setRoute} />;
  }
  return <SpecLoader key={`${task.slug}/${task.version}`} entry={task} setRoute={setRoute} />;
}

/* Fetches the version's detail.json and renders SpecDetail over the index
   entry and the detail together. Until it arrives — or if it cannot — the
   page shows what the index already knows: the heading, the summary and the
   lifecycle notice. */
function SpecLoader({ entry, setRoute }) {
  const { data, error, retry } = useJson(specDetailPath(entry));
  if (data) return <SpecDetail task={{ ...entry, ...data }} setRoute={setRoute} />;
  return (
    <section className="container container--wide tt-spec">
      <div>
        <div style={{ marginBottom: "var(--tt-space-4)" }}>
          <span className="tt-spec__num">{entry.slug} · v{entry.version}</span>
        </div>
        <h1 className="tt-spec__title">{entry.title}</h1>
        <p className="lead" style={{ marginBottom: "var(--tt-space-5)" }}>{entry.summary}</p>
        <LifecycleBanner task={entry} setRoute={setRoute} />
        {error
          ? <FetchFailed what="this specification" error={error} retry={retry}
              githubHref={`https://github.com/trustoverip/dtgwg-trust-tasks-tf/blob/main/specs/${entry.slug}/${entry.version}/spec.md`} />
          : <FetchPending what="specification" />}
      </div>
    </section>
  );
}

/* Uses no hooks — see the note on SpecPage. */
function SpecNotFound({ slug, version, id, registered, setRoute }) {
  const asked = `${slug || id || "(missing slug)"}${version ? `/${version}` : ""}`;
  // A known slug at an unknown version is the likelier typo of the two, and the
  // registry already knows which versions do exist — so offer them.
  const cmpVer = (a, b) => cmpVersion(b, a);
  const siblings = slug ? registered.filter(t => t.slug === slug).sort((a, b) => cmpVer(a.version, b.version)) : [];
  return (
    <section className="container">
      <div className="tt-empty" style={{ padding: "var(--tt-space-6)" }}>
        {registered.length === 0 ? (
          <>
            <h1 className="tt-empty__title">No specifications are currently registered.</h1>
            Add one under <code>specs/&lt;slug&gt;/&lt;version&gt;/</code> and run <code>npm run build</code>.
          </>
        ) : (
          <>
            <h1 className="tt-empty__title">No Trust Task registered for <code>{asked}</code>.</h1>
            {siblings.length > 0 && (
              <span>
                Registered {siblings.length === 1 ? "version" : "versions"} of <code>{slug}</code>:{" "}
                {siblings.map((t, i) => (
                  <React.Fragment key={t.version}>
                    {i > 0 && ", "}
                    <a href={`/spec/${t.slug}/${t.version}`}
                       onClick={(e) => { e.preventDefault(); setRoute({ name: "spec", slug: t.slug, version: t.version }); }}>v{t.version}</a>
                  </React.Fragment>
                ))}
                .<br />
              </span>
            )}
            <a href="/registry" onClick={(e) => { e.preventDefault(); setRoute({ name: "registry" }); }}>
              See the Trust Task registry &rarr;
            </a>
          </>
        )}
      </div>
    </section>
  );
}

function SpecDetail({ task, setRoute }) {
  const typeURI = `https://trusttasks.org/spec/${task.slug}/${task.version}`;
  const [copied, setCopied] = useS(false);
  const [proseHtml, setProseHtml] = useS("");
  const [proseToc, setProseToc] = useS([]);
  const [proseError, setProseError] = useS(null);
  const [activeSection, setActiveSection] = useS("metadata");
  const [showDiff, setShowDiff] = useS(false);

  // All registered versions of this slug (ascending) and the two sides of the
  // diff, defaulting to (previous → current) for the version being viewed.
  const cmpVer = cmpVersion;
  const versions = window.TT_TASKS.filter(t => t.slug === task.slug).sort((a, b) => cmpVer(a.version, b.version));
  const curIdx = versions.findIndex(v => v.version === task.version);
  const prevTask = curIdx > 0 ? versions[curIdx - 1] : null;
  const [diffFrom, setDiffFrom] = useS(task.version);
  const [diffTo, setDiffTo] = useS(task.version);
  useE(() => {
    setDiffFrom(prevTask ? prevTask.version : task.version);
    setDiffTo(task.version);
  }, [task.slug, task.version]);
  // Each side's schema is fetched and resolved ($refs inlined) when the diff
  // is opened, so the diff shows effective content, not $ref pointers +
  // version noise.
  const schemaUrlFor = (ver) => {
    const t = versions.find(v => v.version === ver);
    return t ? `/specs/${t.slug}/${t.version}/payload.schema.json` : null;
  };

  useE(() => {
    if (!task.prosePath) {
      setProseError("This spec has no prosePath; was it built with the registry script?");
      return;
    }
    let cancelled = false;
    setProseHtml(""); setProseToc([]); setProseError(null);
    fetch(task.prosePath, { headers: { "Accept": "text/markdown, text/plain" } })
      .then(r => { if (!r.ok) throw new Error(`Failed to load spec.md (${r.status})`); return r.text(); })
      .then(src => {
        if (cancelled) return;
        const body = stripFrontMatter(src);
        const rawHtml = rewriteProseLinks(ttMarkdown.renderMarkdown(body), task.prosePath);
        const { html, toc } = injectHeadingIds(rawHtml);
        setProseHtml(html);
        setProseToc(toc);
      })
      .catch(e => { if (!cancelled) setProseError(e.message); });
    return () => { cancelled = true; };
  }, [task.prosePath]);

  // Once the prose is rendered, honor any #fragment in the URL — used by request/response
  // navigation (e.g. /spec/acl/grant/1.0#response scrolls to the Response section).
  useE(() => {
    if (!proseHtml || !location.hash) return;
    const id = location.hash.slice(1);
    const el = document.getElementById(id);
    if (el) {
      // Defer one frame so the layout settles before scrollIntoView.
      requestAnimationFrame(() => el.scrollIntoView({ block: "start" }));
    }
  }, [proseHtml]);

  useE(() => {
    const ids = ["metadata", "classification", ...proseToc.map(t => t.id), "schema", "uses", "related"];
    const onScroll = () => {
      for (const sid of ids) {
        const el = document.getElementById(sid);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top > 100) { setActiveSection(sid); return; }
      }
      setActiveSection(ids[ids.length - 1]);
    };
    window.addEventListener("scroll", onScroll);
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, [task.id, proseToc.length]);

  const cat = window.TT_CATEGORIES.find(c => c.id === task.category);

  return (
    <section className="container container--wide tt-spec">
      <div>
        <div style={{ marginBottom: "var(--tt-space-4)" }}>
          <span className="tt-spec__num">{task.slug} · v{task.version}</span>
        </div>
        <h1 className="tt-spec__title">{task.title}</h1>
        <p className="lead" style={{ marginBottom: "var(--tt-space-5)" }}>{task.summary}</p>

        <LifecycleBanner task={task} setRoute={setRoute} />

        <div
          className="tt-type-uri"
          style={{
            display: "flex", alignItems: "stretch",
            border: "1px solid var(--tt-border)",
            borderLeft: `3px solid ${catColor(task.category)}`,
            background: "var(--tt-surface-elev)",
            marginBottom: "var(--tt-space-6)",
            fontFamily: "var(--tt-font-mono)",
            fontSize: "var(--tt-text-sm)",
          }}
        >
          <div style={{ padding: "var(--tt-space-3) var(--tt-space-4)", borderRight: "1px solid var(--tt-border)", color: "var(--tt-text-muted)", letterSpacing: "0.06em", fontSize: "var(--tt-text-xs)", textTransform: "uppercase", display: "flex", alignItems: "center" }}>Type URI</div>
          <code style={{ flex: 1, padding: "var(--tt-space-3) var(--tt-space-4)", overflow: "auto", whiteSpace: "nowrap", color: "var(--tt-text)" }}>{typeURI}</code>
          <button
            type="button"
            onClick={() => copyText(typeURI).then(ok => { if (!ok) return; setCopied(true); setTimeout(() => setCopied(false), 1400); })}
            style={{ borderLeft: "1px solid var(--tt-border)", background: "transparent", padding: "0 var(--tt-space-4)", fontFamily: "var(--tt-font-mono)", fontSize: "var(--tt-text-xs)", textTransform: "uppercase", letterSpacing: "0.06em", color: copied ? catTextColor(task.category) : "var(--tt-text-muted)", cursor: "pointer" }}
          >
            {copied ? "Copied" : "Copy"}
          </button>
          <span className="sr-only" aria-live="polite">{copied ? "Type URI copied" : ""}</span>
        </div>

        <div className="tt-spec__banner">
          <span><b>Status</b> &nbsp; <TTStatus status={task.status} /></span>
          <span><b>Category</b> &nbsp; <a href="/categories" onClick={(e) => { e.preventDefault(); setRoute({ name: "categories" }); }} style={{ color: catTextColor(task.category), borderBottom: 0 }}>{cat ? cat.name : task.category}</a></span>
          <span><b>Updated</b> &nbsp; {task.updated}</span>
          <span>
            <b>Editors</b> &nbsp; {renderAuthorList(task.authors)}
            {task.authorsSource === "git" && <span style={{ color: "var(--tt-text-muted)" }}> (from history)</span>}
          </span>
        </div>

        <h2 id="metadata">Metadata</h2>
        <dl className="tt-meta-grid">
          <dt>Slug</dt><dd>{task.slug}</dd>
          <dt>Version</dt>
          <dd>
            {window.TT_TASKS
              .filter(t => t.slug === task.slug)
              .sort(byVersionDesc)
              .map((v, i) => (
                <React.Fragment key={v.version}>
                  {i > 0 && <span style={{ color: "var(--tt-text-muted)" }}> · </span>}
                  {v.version === task.version
                    ? <b>v{v.version}</b>
                    : <a href={`/spec/${v.slug}/${v.version}`} onClick={(e) => { e.preventDefault(); setRoute({ name: "spec", slug: v.slug, version: v.version }); window.scrollTo(0, 0); }}>v{v.version}</a>}
                  {(v.status === "retired" || v.status === "withdrawn") && <span style={{ fontSize: "0.8em", color: "var(--tt-text-muted)" }}> ({v.status})</span>}
                </React.Fragment>
              ))}
          </dd>
          <dt>Type URI</dt><dd><code style={{ fontFamily: "var(--tt-font-mono)", fontSize: "0.95em" }}>{typeURI}</code></dd>
          <dt>Target framework</dt><dd>{task.targetFrameworkVersion ? `trust-task/${task.targetFrameworkVersion}` : "—"}</dd>
          <dt>Parties</dt><dd>{(task.parties || []).join(" ↔ ") || "—"}</dd>
          <dt>Proof requirement</dt><dd>{proofLevels(task.proofRequirement) || "—"}</dd>
          <dt>Category</dt><dd>{cat ? cat.name : task.category}</dd>
          <dt>Keywords</dt>
          <dd>
            {task.keywords.join(", ")}
            {/* `keywords` and `authors` are optional front matter; when a spec
                omits them the build derives them (slug + category, and
                git history respectively). Saying which is which keeps a
                derived value from reading as an editorial claim. */}
            {task.keywordsSource && task.keywordsSource !== "declared" && (
              <span style={{ color: "var(--tt-text-muted)" }}> — derived from the slug and category</span>
            )}
          </dd>
          {/* Adoption evidence. Always rendered, because the absence is itself
              the thing a reader came for: a draft with implementations behind
              it is a different proposition from a draft that is only a
              proposal. "Not declared" claims nothing either way — the list is
              informative and never exhaustive. */}
          <dt>Implementations</dt>
          <dd>
            {task.knownImplementations && task.knownImplementations.length > 0
              ? task.knownImplementations.map((entry, i) => {
                  const impl = typeof entry === "string" ? { url: entry } : entry;
                  return (
                    <React.Fragment key={impl.url}>
                      {i > 0 && ", "}
                      <a href={impl.url} target="_blank" rel="noreferrer">{impl.name || prettyImplUrl(impl.url)}</a>
                      {impl.role && <span style={{ color: "var(--tt-text-muted)" }}> ({impl.role})</span>}
                    </React.Fragment>
                  );
                })
              : <span style={{ color: "var(--tt-text-muted)" }}>Not declared</span>}
          </dd>
          {/* SPEC §7.3 item 20. Always rendered: a task that declares none has
              exchanges nobody outside them can cite, which a relying party
              needs to know before building on it. */}
          <dt>Outcome evidence</dt>
          <dd>
            {task.outcomeEvidence
              ? (() => {
                  const oe = task.outcomeEvidence;
                  const b = oe.binding || {};
                  const bound = b.challenge
                    ? `challenge at ${b.challenge.initiating} (request) ↔ ${b.challenge.response} (response)`
                    : b.id
                      ? `request id at ${b.id}${b.taskDigest ? `, task digest at ${b.taskDigest}` : ""}`
                      : null;
                  return (
                    <>
                      <code style={{ fontFamily: "var(--tt-font-mono)", fontSize: "0.95em" }}>{oe.response}</code>
                      {bound && <span style={{ color: "var(--tt-text-muted)" }}> — bound by {bound}</span>}
                    </>
                  );
                })()
              : <span style={{ color: "var(--tt-text-muted)" }}>Not declared — exchanges can't be cited as completion evidence</span>}
          </dd>
          {task.maxDocumentBytes && (
            <>
              <dt>Document size bound</dt>
              <dd>
                {["request", "response"].filter((v) => task.maxDocumentBytes[v]).map((v, i) => (
                  <React.Fragment key={v}>
                    {i > 0 && ", "}
                    {v} {task.maxDocumentBytes[v].toLocaleString()} bytes
                  </React.Fragment>
                ))}
              </dd>
            </>
          )}
          {/* The two exceptional-state rows render only when set — a "—" on
              every one of the registry's specs would be noise. */}
          {task.wireCompatibleWith && (
            <>
              <dt>Wire-compatible with</dt>
              <dd>
                <a
                  href={`/spec/${task.slug}/${task.wireCompatibleWith}`}
                  onClick={(e) => { e.preventDefault(); setRoute({ name: "spec", slug: task.slug, version: task.wireCompatibleWith }); window.scrollTo(0, 0); }}
                >v{task.wireCompatibleWith}</a>
                <span style={{ color: "var(--tt-text-muted)" }}> — identical on the wire modulo casing and <code>$ref</code> re-pins; a consumer can accept v{task.wireCompatibleWith} documents by normalizing casing and retyping the URI.</span>
              </dd>
            </>
          )}
          {/* SPEC §9.4 Carried Protocols: the external protocol this spec is
              the Trust Tasks form of. Renders only when declared. */}
          {task.carries && (
            <>
              <dt>Carries</dt>
              <dd>
                {/* `reference` is `format: uri`, which admits any scheme; only
                    an http(s) reference becomes a link. */}
                {/^https?:\/\//i.test(task.carries.reference || "")
                  ? <a href={task.carries.reference} target="_blank" rel="noreferrer">{task.carries.protocol} {task.carries.version}</a>
                  : <span>{task.carries.protocol} {task.carries.version}</span>}
                {" "}operation <code>{task.carries.operation}</code>
                <span style={{ color: "var(--tt-text-muted)" }}> — this specification is that operation carried as a Trust Task; its meaning is the protocol's (<SpecRef section="9.4" setRoute={setRoute}>SPEC §9.4</SpecRef>).</span>
              </dd>
            </>
          )}
          {task.supersededBy && (
            <>
              <dt>Superseded by</dt>
              <dd>{renderSupersededBy(task.supersededBy, setRoute)}</dd>
            </>
          )}
        </dl>

        <ClassificationPanel task={task} setRoute={setRoute} />

        {proseError && (
          <div className="tt-empty" style={{ padding: "var(--tt-space-5)", margin: "var(--tt-space-5) 0" }}>
            <b>Couldn't load this specification's prose.</b><br />
            {proseError}<br />
            <a href={`https://github.com/trustoverip/dtgwg-trust-tasks-tf/blob/main/specs/${task.slug}/${task.version}/spec.md`} target="_blank" rel="noreferrer">Read it on GitHub →</a>
          </div>
        )}
        {!proseError && !proseHtml && (
          <p style={{ color: "var(--tt-text-muted)" }}>Loading specification…</p>
        )}
        {!proseError && proseHtml && (
          <TTProse html={proseHtml} onClick={onProseClick} />
        )}

        <h2 id="schema">JSON Schema</h2>
        <p>The normative JSON Schema for this Trust Task's <code>payload</code> member (Draft 2020-12). The outer document structure (<code>id</code>, <code>type</code>, <code>issuer</code>, <code>recipient</code>, <code>issuedAt</code>, <code>expiresAt</code>, <code>proof</code>) is defined by the framework specification.</p>
        <CodeBlock json={task.schema} />

        {versions.length > 1 && (
          <div style={{ marginTop: "var(--tt-space-4)" }}>
            <button
              className="btn btn--ghost"
              aria-expanded={showDiff}
              onClick={() => setShowDiff(!showDiff)}
            >
              {showDiff ? "Hide" : "Compare"} payload-schema versions {showDiff ? "↑" : "↓"}
            </button>
            {showDiff && (
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "var(--tt-space-3)", flexWrap: "wrap", margin: "var(--tt-space-4) 0 var(--tt-space-2)", fontFamily: "var(--tt-font-mono)", fontSize: "var(--tt-text-sm)" }}>
                  <span style={{ color: "var(--tt-text-muted)" }}>Compare</span>
                  <VersionSelect versions={versions} value={diffFrom} onChange={setDiffFrom} />
                  <span style={{ color: "var(--tt-text-muted)" }}>→</span>
                  <VersionSelect versions={versions} value={diffTo} onChange={setDiffTo} />
                </div>
                <SchemaVersionDiff fromUrl={schemaUrlFor(diffFrom)} toUrl={schemaUrlFor(diffTo)} fromVer={diffFrom} toVer={diffTo} />
              </div>
            )}
          </div>
        )}

        <h2 id="uses">Shared Schemas Used</h2>
        <p style={{ color: "var(--tt-text-muted)", marginTop: "calc(-1 * var(--tt-space-3))" }}>
          Reusable building blocks this task's payload schema references via <code>$ref</code> — framework primitives, family-level shared definitions, and method extensions.
        </p>
        <UsesPanel uses={task.uses} setRoute={setRoute} />

        <h2 id="related">Related Trust Tasks</h2>
        <div style={{ display: "flex", flexDirection: "column", gap: "var(--tt-space-3)" }}>
          {(task.related || []).map(rid => {
            const r = window.TT_TASKS.find(t => t.id === rid);
            if (!r) return null;
            return (
              <a key={rid} href={`/spec/${(window.TT_TASKS.find(x=>x.id===rid)||{}).slug}/${(window.TT_TASKS.find(x=>x.id===rid)||{}).version}`} onClick={(e) => { e.preventDefault(); (() => { const rr = window.TT_TASKS.find(x => x.id === rid); setRoute({ name: "spec", slug: rr?.slug, version: rr?.version }); })(); window.scrollTo(0, 0); }}
                 style={{ padding: "var(--tt-space-4)", border: "1px solid var(--tt-border)", borderRadius: "var(--tt-radius)", display: "flex", justifyContent: "space-between", borderBottom: "1px solid var(--tt-border)", textDecoration: "none", color: "inherit" }}>
                <span><span style={{ fontFamily: "var(--tt-font-mono)", fontSize: "var(--tt-text-xs)", color: "var(--tt-text-muted)", letterSpacing: "0.06em", marginRight: "var(--tt-space-3)" }}>{r.slug}</span>{r.title}</span>
                <TTStatus status={r.status} />
              </a>
            );
          })}
          {(!task.related || task.related.length === 0) && <p style={{ color: "var(--tt-text-muted)" }}>No related tasks recorded.</p>}
        </div>

        <div style={{ marginTop: "var(--tt-space-8)", paddingTop: "var(--tt-space-5)", borderTop: "1px solid var(--tt-line)", display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "var(--tt-space-4)" }}>
          <a href="/registry" onClick={(e) => { e.preventDefault(); setRoute({ name: "registry" }); }} className="btn btn--ghost">← Back to registry</a>
          <a href={`https://github.com/trustoverip/dtgwg-trust-tasks-tf/blob/main/specs/${task.slug}/${task.version}/spec.md`} target="_blank" rel="noreferrer" className="btn btn--ghost">Edit on GitHub →</a>
        </div>
      </div>

      <nav className="tt-spec__sidebar" aria-label="On this page">
        <div className="tt-toc-title">On this page</div>
        <ol className="tt-toc">
          {[
            { id: "metadata", text: "Metadata" },
            { id: "classification", text: "Why this classification" },
            ...proseToc,
            { id: "schema", text: "JSON Schema" },
            { id: "uses", text: "Shared Schemas Used" },
            { id: "related", text: "Related Trust Tasks" }
          ].map(({ id: sid, text }) => (
            <li key={sid}><a href={`#${sid}`} className={activeSection === sid ? "active" : ""}>{text}</a></li>
          ))}
        </ol>
      </nav>
    </section>
  );
}

/* ============================================================
   CATEGORIES
   ============================================================ */
function CategoriesPage({ setRoute }) {
  const counts = useM(() => countSlugsByCategory(window.TT_TASKS), []);
  return (
    <React.Fragment>
      <PageHero
        eyebrow="Browse"
        title="Categories"
        lede="Every Trust Task belongs to a category — the broad domain in which the task makes sense. Pick a category to scope the registry."
      />
      <section>
        <div className="container">
          <div className="tt-cat-grid">
            {window.TT_CATEGORIES.map(c => (
              <a
                key={c.id}
                className="tt-cat-tile"
                style={{ "--accent": catColor(c.id) }}
                href={`/registry/${c.id}`}
                onClick={(e) => { e.preventDefault(); setRoute({ name: "registry", cat: c.id }); }}
              >
                <span className="tt-cat-tile__count">{counts[c.id] || 0} {(counts[c.id] || 0) === 1 ? "spec" : "specs"}</span>
                <h2>{c.name}</h2>
                <p style={{ margin: 0 }}>{c.blurb}</p>
              </a>
            ))}
          </div>
        </div>
      </section>
    </React.Fragment>
  );
}

/* ============================================================
   ABOUT
   ============================================================ */
function AboutPage() {
  return (
    <React.Fragment>
      <PageHero
        eyebrow="About"
        title="What is a Trust Task?"
        lede="A specification framework for the verifiable work that happens between two or more parties — self-contained, transport-agnostic, JSON-based."
      />
      <section>
        <div className="container">
          <h2>Three properties.</h2>
          <p className="lead">Every Trust Task definition adheres to three properties. They are non-negotiable; together they make the task portable, durable, and unambiguous.</p>

          <div className="grid grid--3" style={{ marginTop: "var(--tt-space-6)" }}>
            <article className="card card--accent card--coral">
              <div className="card__index">01 · Self-contained</div>
              <h3 className="card__title">Everything in one document.</h3>
              <p>A Trust Task contains all relevant information needed to complete the task within the definition itself — parties, scope, criteria, schema. No hidden context.</p>
            </article>
            <article className="card card--accent card--teal">
              <div className="card__index">02 · Transport-agnostic</div>
              <h3 className="card__title">Indifferent to delivery.</h3>
              <p>The definition does not assume any particular protocol or channel. DIDComm, HTTP, message queue, paper — the task is the task.</p>
            </article>
            <article className="card card--accent card--violet">
              <div className="card__index">03 · JSON-based</div>
              <h3 className="card__title">One canonical encoding.</h3>
              <p>JSON is the single normative serialization. Other encodings MAY be derived; the JSON document is authoritative.</p>
            </article>
          </div>

          <hr className="protocol-rule" aria-hidden="true" />

          <h2>Why a registry?</h2>
          <p>
            Two parties only achieve interoperability when they agree on the shape of the task they're cooperating on.
            A central registry of Trust Task specifications gives implementers a finite, well-known vocabulary —
            the same way IANA registries serve the broader internet.
          </p>
          <p>
            This site is the canonical reference. Each specification is editable on GitHub; the registry index here
            is generated from the source repository.
          </p>

          <h2>Who runs this?</h2>
          <p>
            The Trust Tasks specification is developed under the <a href="https://trustoverip.org" target="_blank" rel="noreferrer">Trust Over IP</a> Digital Trust Graph Working Group (DTGWG), as a task force.
            Membership is open; contribution happens in the open via the GitHub repository.
          </p>
          <p>
            Trust Tasks is one layer of a wider verifiable-trust stack alongside DTG Credentials, Verifiable Trust
            Infrastructure, and OpenVTC. See the <a href="/ecosystem" onClick={(e) => { e.preventDefault(); window.history.pushState(null, "", "/ecosystem"); window.dispatchEvent(new PopStateEvent("popstate")); }}>ecosystem page</a> for how they fit together.
          </p>
        </div>
      </section>
    </React.Fragment>
  );
}

/* ============================================================
   ECOSYSTEM
   ============================================================ */
function EcosystemPage({ setRoute }) {
  const projects = window.TT_ECOSYSTEM || [];
  const accentColor = (a) => `var(--tt-${a})`;

  return (
    <React.Fragment>
      <PageHero
        eyebrow="Ecosystem"
        title="The verifiable-trust stack."
        lede="Trust Tasks doesn't stand alone. It composes with a small set of related specifications and reference implementations that together let two parties exchange verifiable work — and a community of parties build a graph of trust around it."
      />

      <section>
        <div className="container">
          <h2>How the layers fit.</h2>
          <p style={{ color: "var(--tt-text-muted)" }}>
            Each project is independently usable; together they're a complete stack.
          </p>

          <div className="grid grid--4" style={{ marginTop: "var(--tt-space-5)", gap: "var(--tt-space-4)" }}>
            <article className="card" style={{ borderTop: `3px solid ${accentColor("violet")}` }}>
              <div className="card__index" style={{ color: accentText("violet") }}>Layer 01</div>
              <h3 className="card__title">Vocabulary</h3>
              <p>What two parties exchange. Typed, JSON, transport-agnostic.</p>
              <div style={{ fontFamily: "var(--tt-font-mono)", fontSize: "var(--tt-text-xs)", color: "var(--tt-text-muted)", marginTop: "var(--tt-space-2)" }}>Trust Tasks</div>
            </article>
            <article className="card" style={{ borderTop: `3px solid ${accentColor("teal")}` }}>
              <div className="card__index" style={{ color: accentText("teal") }}>Layer 02</div>
              <h3 className="card__title">Credentials</h3>
              <p>What participants carry. Six W3C VC types from the DTG.</p>
              <div style={{ fontFamily: "var(--tt-font-mono)", fontSize: "var(--tt-text-xs)", color: "var(--tt-text-muted)", marginTop: "var(--tt-space-2)" }}>DTG Credentials</div>
            </article>
            <article className="card" style={{ borderTop: `3px solid ${accentColor("coral")}` }}>
              <div className="card__index" style={{ color: accentText("coral") }}>Layer 03</div>
              <h3 className="card__title">Infrastructure</h3>
              <p>What holds keys and authorizes operations. The VTA.</p>
              <div style={{ fontFamily: "var(--tt-font-mono)", fontSize: "var(--tt-text-xs)", color: "var(--tt-text-muted)", marginTop: "var(--tt-space-2)" }}>Verifiable Trust Infrastructure</div>
            </article>
            <article className="card" style={{ borderTop: `3px solid ${accentColor("amber")}` }}>
              <div className="card__index" style={{ color: accentText("amber") }}>Layer 04</div>
              <h3 className="card__title">Tooling</h3>
              <p>What developers use to participate in a community.</p>
              <div style={{ fontFamily: "var(--tt-font-mono)", fontSize: "var(--tt-text-xs)", color: "var(--tt-text-muted)", marginTop: "var(--tt-space-2)" }}>OpenVTC</div>
            </article>
          </div>

          <hr className="protocol-rule" aria-hidden="true" />

          <h2>Projects.</h2>

          <div style={{ display: "flex", flexDirection: "column", gap: "var(--tt-space-5)", marginTop: "var(--tt-space-5)" }}>
            {projects.map(p => (
              <article
                key={p.id}
                style={{
                  display: "grid",
                  gridTemplateColumns: "minmax(0, 1fr)",
                  border: "1px solid var(--tt-border)",
                  borderLeft: `3px solid ${accentColor(p.accent)}`,
                  background: p.self ? "var(--tt-surface-elev)" : "transparent",
                  padding: "var(--tt-space-5) var(--tt-space-6)",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", flexWrap: "wrap", gap: "var(--tt-space-3)", marginBottom: "var(--tt-space-3)" }}>
                  <div>
                    <div style={{ fontFamily: "var(--tt-font-mono)", fontSize: "var(--tt-text-xs)", letterSpacing: "0.06em", textTransform: "uppercase", color: accentText(p.accent), marginBottom: "var(--tt-space-1)" }}>
                      {p.role}{p.self ? " · this site" : ""}
                    </div>
                    <h3 style={{ margin: 0 }}>{p.name}</h3>
                    <div style={{ fontFamily: "var(--tt-font-serif, var(--tt-font-display))", fontStyle: "italic", color: "var(--tt-text-muted)", marginTop: "var(--tt-space-1)" }}>{p.tagline}</div>
                  </div>
                  <span className="pill" style={{ borderColor: accentColor(p.accent), color: accentText(p.accent), textTransform: "capitalize" }}>
                    <span className="dot" style={{ background: accentColor(p.accent) }}></span>
                    {p.tier}
                  </span>
                </div>

                <p style={{ color: "var(--tt-text-muted)", marginTop: 0 }}>{p.summary}</p>

                {p.bullets && p.bullets.length > 0 && (
                  <ul style={{ margin: "var(--tt-space-3) 0 var(--tt-space-4)", paddingLeft: "1.1em", color: "var(--tt-text-muted)", lineHeight: 1.7 }}>
                    {p.bullets.map(b => <li key={b}>{b}</li>)}
                  </ul>
                )}

                <div style={{ display: "flex", gap: "var(--tt-space-4)", flexWrap: "wrap", fontFamily: "var(--tt-font-mono)", fontSize: "var(--tt-text-xs)", letterSpacing: "0.06em", textTransform: "uppercase" }}>
                  {p.primary && (
                    <a href={p.primary.href} target="_blank" rel="noreferrer" style={{ color: accentText(p.accent), borderBottom: 0 }}>
                      {p.primary.label} →
                    </a>
                  )}
                  {p.repo && (
                    <a href={p.repo} target="_blank" rel="noreferrer" style={{ color: "var(--tt-text-muted)", borderBottom: 0 }}>
                      {p.repo.replace("https://", "")} →
                    </a>
                  )}
                  {p.spec && (
                    <a href={p.spec.href} target="_blank" rel="noreferrer" style={{ color: "var(--tt-text-muted)", borderBottom: 0 }}>
                      {p.spec.label} →
                    </a>
                  )}
                </div>
              </article>
            ))}
          </div>

          <hr className="protocol-rule" aria-hidden="true" />

          <h2>Adding a project.</h2>
          <p>
            The ecosystem grows. If you maintain a specification, library, or service that builds on
            Trust Tasks — or that Trust Tasks builds on — open a PR against{" "}
            <a href="https://github.com/trustoverip/dtgwg-trust-tasks-tf" target="_blank" rel="noreferrer">the registry repository</a>{" "}
            adding your project to <code style={{ fontFamily: "var(--tt-font-mono)", fontSize: "0.95em" }}>assets/ecosystem.js</code>.
            Listings are reviewed by the DTGWG task force; the bar is alignment with the
            self-contained, transport-agnostic, JSON-based principles.
          </p>
        </div>
      </section>
    </React.Fragment>
  );
}

/* ============================================================
   CONTRIBUTING
   ============================================================ */
function ContributingPage() {
  return (
    <React.Fragment>
      <PageHero
        eyebrow="Contributing"
        title="Propose a new Trust Task."
        lede="The registry grows through proposal, review, and ratification — entirely in the open, on GitHub. Here's the path from idea to published spec."
      />
      <section>
        <div className="container">
          <h2>The lifecycle.</h2>
          <ol style={{ paddingLeft: "1.2em", lineHeight: 1.9, color: "var(--tt-text-muted)" }}>
            <li><b style={{ color: "var(--tt-text)" }}>Propose.</b> Open an issue on the <a href="https://github.com/trustoverip/dtgwg-trust-tasks-tf/issues" target="_blank" rel="noreferrer">repository</a> describing the task: parties, motivation, prior art. The task force triages within two weeks.</li>
            <li><b style={{ color: "var(--tt-text)" }}>Draft.</b> Once accepted, fork the spec template and submit a pull request. The task is assigned a slug (e.g. <code>acl/change-role</code>) and lands in the registry as <i>draft</i>.</li>
            <li><b style={{ color: "var(--tt-text)" }}>Review.</b> Public review during DTGWG meetings. Two implementations from independent parties are required before promotion.</li>
            <li><b style={{ color: "var(--tt-text)" }}>Candidate.</b> Once implementations are demonstrated, the spec moves to <i>candidate</i> status. The schema is frozen except for clarifications.</li>
            <li><b style={{ color: "var(--tt-text)" }}>Standard.</b> After a 90-day stability window with no breaking changes, the candidate is promoted to <i>standard</i>. Future revisions follow a <code style={{ fontFamily: "var(--tt-font-mono)" }}>major.minor</code> version scheme: minor bumps are backwards-compatible additions, major bumps indicate breaking changes.</li>
          </ol>

          <hr className="protocol-rule" aria-hidden="true" />

          <h2>What makes a good Trust Task?</h2>
          <ul style={{ lineHeight: 1.9, color: "var(--tt-text-muted)" }}>
            <li>Two or more identifiable parties with a clear role in the task.</li>
            <li>A specific, finite outcome — &ldquo;the task is complete when X.&rdquo;</li>
            <li>A JSON schema small enough to be implemented in an afternoon.</li>
            <li>No assumptions about transport, framework, or vendor.</li>
            <li>An obvious place in the existing taxonomy (or a strong argument for a new category).</li>
          </ul>

          <div style={{ marginTop: "var(--tt-space-7)", display: "flex", gap: "var(--tt-space-3)", flexWrap: "wrap" }}>
            <a className="btn btn--primary" href="https://github.com/trustoverip/dtgwg-trust-tasks-tf" target="_blank" rel="noreferrer">Open the repository →</a>
            <a className="btn btn--ghost" href="https://trustoverip.org/get-involved/membership/" target="_blank" rel="noreferrer">Join ToIP</a>
          </div>
        </div>
      </section>
    </React.Fragment>
  );
}

/* ============================================================
   GLOSSARY
   ============================================================ */
function GlossaryPage() {
  const terms = [
    ["Trust Task", "A self-contained, transport-agnostic, JSON-based specification for verifiable work between two or more parties."],
    ["Entity", "A participant in a Trust Task. Identified by a Verifiable Identifier (VID); may be a natural person, legal person, or autonomous agent."],
    ["Verifiable Identifier (VID)", "A string identifier whose controller is verifiable under a trust framework. DIDs are one realization; others include X.509 subjects, OIDC subject identifiers, and key thumbprints. The framework does not constrain the VID scheme."],
    ["Document identifier", "The globally unique string carried in a Trust Task document's id member. UUIDv4 is the recommended default; any unique string is permitted."],
    ["Thread identifier", "The optional string carried in a Trust Task document's threadId member that correlates the document with others in the same logical exchange (e.g. a response back to its originating request)."],
    ["Proof", "An optional W3C Data Integrity Proof attached to a Trust Task document via the proof member, binding the document's content to its issuer."],
    ["Initiator", "The entity that proposes a task. Responsible for drafting scope, criteria, and deadline."],
    ["Counterparty", "The entity that accepts and performs a task proposed by an initiator."],
    ["Schema", "A JSON Schema (Draft 2020-12) document that constrains the shape of a Trust Task instance. Normative."],
    ["Conformance", "A producer or consumer of a Trust Task is conformant if it adheres to the requirements stated in §4 of the relevant specification."],
    ["Status", "The maturity level of a specification: draft (working), candidate (frozen, two implementations), or standard (stable, 90 days unchanged)."],
    ["Verification", "The act of confirming a task is complete. Both parties co-sign the result; the verification is itself portable evidence."],
    ["Transport", "Any channel that conveys a Trust Task instance from one party to another. The specification is indifferent to the choice."],
    ["Trust Registry", "A queryable directory of authorized entities and their roles within a governance framework. See the trust-registry-query specification."],
  ];
  return (
    <React.Fragment>
      <PageHero
        eyebrow="Glossary"
        title="Terms used across the registry."
        lede="Working definitions of recurring concepts. Where these conflict with a specification's local definition, the local definition wins."
      />
      <section>
        <div className="container">
          <dl className="tt-glossary">
            {terms.map(([term, def]) => (
              <div key={term}>
                <dt>{term}</dt>
                <dd>{def}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </React.Fragment>
  );
}

/* ============================================================
   FRAMEWORK SPEC (renders SPEC.md as HTML)
   ============================================================ */
function FrameworkSpecPage({ setRoute }) {
  const [html, setHtml] = useS("");
  const [error, setError] = useS(null);

  useE(() => {
    let cancelled = false;
    fetch("/SPEC.md", { headers: { "Accept": "text/markdown, text/plain" } })
      .then(r => {
        if (!r.ok) throw new Error(`Failed to load specification (${r.status})`);
        return r.text();
      })
      .then(text => {
        if (cancelled) return;
        const rawHtml = rewriteProseLinks(ttMarkdown.renderMarkdown(text), "/SPEC.md");
        const { html: withIds } = injectHeadingIds(rawHtml);
        setHtml(withIds);
      })
      .catch(e => { if (!cancelled) setError(e.message); });
    return () => { cancelled = true; };
  }, []);

  useE(() => {
    if (!html || !location.hash) return;
    const id = location.hash.slice(1);
    const el = document.getElementById(id);
    if (el) {
      // Defer one frame so layout settles before we scroll.
      requestAnimationFrame(() => el.scrollIntoView({ block: "start" }));
    }
  }, [html]);

  return (
    <React.Fragment>
      <PageHero
        eyebrow="Framework specification"
        title="The Trust Tasks framework"
        lede="The normative framework specification — document structure, version scheme, namespace, error responses, and transport bindings — generated from its canonical source, trustoverip/dtgwg-trust-tasks-spec."
      >
        <div style={{ display: "flex", gap: "var(--tt-space-3)", flexWrap: "wrap", marginTop: "var(--tt-space-4)" }}>
          <a className="btn btn--ghost" href="https://github.com/trustoverip/dtgwg-trust-tasks-spec" target="_blank" rel="noreferrer">View the canonical source →</a>
          <a className="btn btn--ghost" href="/registry" onClick={(e) => { e.preventDefault(); setRoute({ name: "registry" }); }}>Browse the registry →</a>
        </div>
      </PageHero>

      <section style={{ paddingBlock: "var(--tt-space-6)" }}>
        <div className="container">
          {error && (
            <div className="tt-empty" style={{ padding: "var(--tt-space-6)" }}>
              <b>Couldn't load the specification.</b><br />
              {error}<br />
              <a href="https://github.com/trustoverip/dtgwg-trust-tasks-tf/blob/main/SPEC.md" target="_blank" rel="noreferrer">Read it on GitHub →</a>
            </div>
          )}
          {!error && !html && (
            <div className="tt-empty" style={{ padding: "var(--tt-space-6)" }}>Loading specification…</div>
          )}
          {!error && html && (
            <TTProse html={html} onClick={onProseClick} />
          )}
        </div>
      </section>
    </React.Fragment>
  );
}

/* ============================================================
   IMPLEMENTATIONS — reference Rust crates + quickstart
   ============================================================ */
/* The library index at /implementations — all four reference libraries, and a
 * matrix of what each one can actually do.
 *
 * The matrix is the point of the page. "Which languages are there" is a list;
 * "can I do TSP from Dart" is the question a reader arrives with, and the
 * matrix answers it instead of leaving it discoverable only by reading the
 * source tree.
 *
 * Both lists come from assets/libraries.js and are checked against the source
 * tree by `checkLibraryRegistry()` at build time, so a library cannot claim a
 * transport it does not ship and a published binding cannot go unlisted. The
 * prose around the matrix is derived from the same data — every hand-written
 * count and "X ships Y" sentence here went stale (#1158).
 */
const NUMBER_WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
function numberWord(n) { return NUMBER_WORDS[n] || String(n); }
function capitalized(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
function listJoin(items) {
  if (items.length <= 1) return items.join("");
  return items.slice(0, -1).join(", ") + " and " + items[items.length - 1];
}

function ImplementationsPage({ setRoute }) {
  const accent = (c) => `var(--tt-${c})`;
  const libs = window.TT_LIBRARIES || [];
  const caps = window.TT_LIBRARY_CAPABILITIES || [];
  const capLabel = (id) => (caps.find(c => c.id === id) || {}).label || id;
  // "Rust ships TSP, HTTPS, …; Go ships DIDComm v2 (TSP built, not yet released)"
  const transportSummary = libs.map(lib => {
    const bindings = (lib.capabilities || []).filter(id => id.startsWith("binding:"));
    const released = bindings.filter(id => !((lib.transports || {})[id] || {}).unreleased).map(capLabel);
    const unreleased = bindings.filter(id => ((lib.transports || {})[id] || {}).unreleased).map(capLabel);
    let s = released.length ? `${lib.language} ships ${listJoin(released)}` : `${lib.language} ships no transport binding yet`;
    if (unreleased.length) s += ` (${listJoin(unreleased)} built, not yet released)`;
    return s;
  }).join("; ");
  const latestBundle = (() => {
    const t = (window.TT_TASKS || []).find(x => x.slug === "acl/grant" && x.lifecycle && x.lifecycle.state === "current");
    return t ? `/specs/${t.slug}/${t.version}/bundle.json` : null;
  })();

  // Row groups, in first-seen order, so the matrix keeps the ordering
  // libraries.js declares rather than an alphabetical one nobody chose.
  const groups = [];
  for (const c of caps) if (!groups.includes(c.group)) groups.push(c.group);

  const has = (lib, capId) => (lib.capabilities || []).includes(capId);

  const bindingHref = (slug) => {
    const all = (window.TT_BINDINGS || []).filter(b => b.slug === slug);
    if (all.length === 0) return null;
    const latest = all.slice().sort(byVersionDesc)[0];
    return { slug, version: latest.version };
  };

  const cellStyle = {
    padding: "var(--tt-space-3) var(--tt-space-4)",
    borderTop: "1px solid var(--tt-border)",
    textAlign: "center",
    verticalAlign: "middle",
  };

  return (
    <React.Fragment>
      <PageHero
        eyebrow="Reference libraries"
        title={`${capitalized(numberWord(libs.length))} languages, one contract.`}
        lede={`Trust Tasks has ${numberWord(libs.length)} reference client libraries. Each generates typed payloads from the registry's bundles for the specifications an application pins, and implements the SPEC §7.2 consumer pipeline; a cross-language conformance check holds them to the same verdict on the same document. Transport bindings are where they differ.`}
      >
        <div style={{ display: "flex", gap: "var(--tt-space-3)", flexWrap: "wrap", marginTop: "var(--tt-space-4)" }}>
          <a className="btn btn--ghost" href="/bindings" onClick={(e) => { e.preventDefault(); setRoute({ name: "bindings" }); }}>Transport bindings →</a>
          <a className="btn btn--ghost" href="https://github.com/trustoverip/dtgwg-trust-tasks-tf" target="_blank" rel="noreferrer">Source on GitHub →</a>
        </div>
      </PageHero>

      {/* GENERATE FROM THE REGISTRY (#1158) — the direction the libraries
          have taken (docs/design/consumer-side-generation.md), which the site
          did not mention anywhere. */}
      <section id="generate" style={{ paddingBlock: "var(--tt-space-7)" }}>
        <div className="container">
          <span className="eyebrow" style={{ marginBottom: "var(--tt-space-4)", display: "inline-flex" }}>Generate from the registry</span>
          <h2 style={{ marginTop: "var(--tt-space-2)" }}>Pin the tasks you use; generate their types.</h2>
          <p style={{ color: "var(--tt-text-muted)", maxWidth: "62ch" }}>
            Every specification version is published as a self-contained, content-addressed <b>registry bundle</b>: its payload and response schemas with every <code>$ref</code> inlined, its front-matter policy, error codes and lifecycle, in canonical JSON named by its <code>sha256:</code> digest. An application pins the versions it implements, vendors their bundles, and generates its types from them at build time — no network, and nothing it did not ask for.
          </p>
          <ul style={{ color: "var(--tt-text-muted)", maxWidth: "62ch", lineHeight: 1.8 }}>
            <li><a href="/specs/index.json"><code>/specs/index.json</code></a> — every version, with its digest, status and <code>extends</code> chain.</li>
            {latestBundle && <li><a href={latestBundle}><code>{latestBundle}</code></a> — one version's bundle; every version has one at <code>/specs/&lt;slug&gt;/&lt;M.N&gt;/bundle.json</code>.</li>}
            <li><code>/specs/by-digest/sha256-&lt;hex&gt;.json</code> — the append-only store a lockfile fetches from, so a pinned digest keeps resolving after a draft changes.</li>
          </ul>
          <p style={{ color: "var(--tt-text-muted)", maxWidth: "62ch" }}>
            The <a href="https://github.com/trustoverip/dtgwg-trust-tasks-tf/tree/main/trust-tasks-cli" target="_blank" rel="noreferrer"><code>trust-tasks</code> CLI</a> keeps the pins — <code>trust-tasks.toml</code> for intent, <code>trust-tasks.lock</code> for the resolved digests — and runs your language's generator over them:
          </p>
          <CodeBlock language="sh" json={`cargo install trust-tasks-cli
trust-tasks add acl/grant vault/upsert   # pin, and vendor the bundles
trust-tasks check                        # offline, for CI: digests, lock, manifest
trust-tasks generate --lang ts --out src/tasks`} />
          <div style={{ overflowX: "auto", marginTop: "var(--tt-space-5)", border: "1px solid var(--tt-border)", background: "var(--tt-surface-elev)" }}>
            <table style={{ borderCollapse: "collapse", width: "100%", minWidth: "36rem" }}>
              <caption className="sr-only">Generator for each library</caption>
              <thead>
                <tr>
                  <th scope="col" style={{ textAlign: "left", padding: "var(--tt-space-3) var(--tt-space-4)", fontFamily: "var(--tt-font-mono)", fontSize: "var(--tt-text-xs)", letterSpacing: "0.06em", textTransform: "uppercase", color: "var(--tt-text-muted)", fontWeight: 400 }}>Library</th>
                  <th scope="col" style={{ textAlign: "left", padding: "var(--tt-space-3) var(--tt-space-4)", fontFamily: "var(--tt-font-mono)", fontSize: "var(--tt-text-xs)", letterSpacing: "0.06em", textTransform: "uppercase", color: "var(--tt-text-muted)", fontWeight: 400 }}>Generator</th>
                </tr>
              </thead>
              <tbody>
                {libs.filter(lib => lib.generate).map(lib => (
                  <tr key={lib.id}>
                    <th scope="row" style={{ textAlign: "left", padding: "var(--tt-space-3) var(--tt-space-4)", borderTop: "1px solid var(--tt-border)", fontWeight: 400, whiteSpace: "nowrap" }}>{lib.language}</th>
                    <td style={{ padding: "var(--tt-space-3) var(--tt-space-4)", borderTop: "1px solid var(--tt-border)" }}>
                      <div style={{ fontFamily: "var(--tt-font-mono)", fontSize: "var(--tt-text-sm)" }}>{lib.generate.package}</div>
                      <code style={{ fontSize: "var(--tt-text-xs)", color: "var(--tt-text-muted)" }}>{lib.generate.how}</code>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p style={{ color: "var(--tt-text-muted)", maxWidth: "62ch", marginTop: "var(--tt-space-5)" }}>
            <b>The prebuilt modules are deprecated.</b> TypeScript, Go and Dart still ship a generated module for every specification in the registry, and trust-tasks-rs for every version published before 28 November 2026 (a newer one is generated only by the application, which keeps the crate under crates.io's upload limit); each is marked deprecated in all four — <code>#[deprecated]</code>, <code>@deprecated</code>, <code>Deprecated:</code>, <code>@Deprecated</code> — in favour of generating the ones you pin. The framework's own specifications are not affected: the runtimes speak them. The model is described in <a href="https://github.com/trustoverip/dtgwg-trust-tasks-tf/blob/main/docs/design/consumer-side-generation.md" target="_blank" rel="noreferrer">consumer-side generation</a>.
          </p>
        </div>
      </section>

      <hr className="protocol-rule container" aria-hidden="true" />

      {/* THE LIBRARIES */}
      <section style={{ paddingBlock: "var(--tt-space-7)" }}>
        <div className="container">
          <span className="eyebrow" style={{ marginBottom: "var(--tt-space-4)", display: "inline-flex" }}>Published libraries</span>
          <h2 style={{ marginTop: "var(--tt-space-2)" }}>{libs.length} reference {libs.length === 1 ? "library" : "libraries"}.</h2>
          <p style={{ color: "var(--tt-text-muted)", maxWidth: "62ch" }}>
            Each is generated from the same registry and published to its own language's package registry. Pick the one your consumer is written in; the wire format is identical either way.
          </p>

          <div style={{ display: "flex", flexDirection: "column", gap: "var(--tt-space-4)", marginTop: "var(--tt-space-6)" }}>
            {libs.map(lib => (
              <article
                key={lib.id}
                style={{
                  border: "1px solid var(--tt-border)",
                  borderLeft: `3px solid ${accent(lib.accent)}`,
                  padding: "var(--tt-space-5) var(--tt-space-6)",
                  background: "var(--tt-surface-elev)",
                }}
              >
                <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: "var(--tt-space-4)", flexWrap: "wrap", marginBottom: "var(--tt-space-3)" }}>
                  <div>
                    <div style={{ fontFamily: "var(--tt-font-mono)", fontSize: "var(--tt-text-xs)", letterSpacing: "0.06em", textTransform: "uppercase", color: accentText(lib.accent), marginBottom: "var(--tt-space-1)" }}>
                      {lib.language} · {lib.registry}
                    </div>
                    <h3 style={{ margin: 0, fontFamily: "var(--tt-font-mono)" }}>{lib.name}</h3>
                    <div style={{ fontFamily: "var(--tt-font-serif, var(--tt-font-display))", fontStyle: "italic", color: "var(--tt-text-muted)", marginTop: "var(--tt-space-1)" }}>
                      {lib.tagline}
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: "var(--tt-space-4)", flexWrap: "wrap", fontFamily: "var(--tt-font-mono)", fontSize: "var(--tt-text-xs)", letterSpacing: "0.06em", textTransform: "uppercase", whiteSpace: "nowrap" }}>
                    {lib.docsUrl && (
                      <a href={lib.docsUrl} target="_blank" rel="noreferrer" style={{ color: accentText(lib.accent), borderBottom: 0 }}>Docs →</a>
                    )}
                    <a href={lib.packageUrl} target="_blank" rel="noreferrer" style={{ color: accentText(lib.accent), borderBottom: 0 }}>{lib.registry} →</a>
                    <a href={`https://github.com/trustoverip/dtgwg-trust-tasks-tf/tree/main/${lib.dir}`} target="_blank" rel="noreferrer" style={{ color: accentText(lib.accent), borderBottom: 0 }}>Source →</a>
                  </div>
                </div>

                <p style={{ color: "var(--tt-text-muted)", marginTop: 0 }}>{linkifySpec(lib.summary, setRoute)}</p>

                <CodeBlock json={lib.install} language="sh" />

                {lib.detail && (
                  <p style={{ marginTop: "var(--tt-space-4)", marginBottom: 0, fontSize: "var(--tt-text-sm)" }}>
                    <a href={`/implementations/${lib.detail}`} onClick={(e) => { e.preventDefault(); setRoute({ name: "implementation", id: lib.detail }); }}>
                      {lib.detail === "rust" ? "Crate-by-crate walkthrough, with worked examples →" : "Package-by-package walkthrough →"}
                    </a>
                  </p>
                )}
              </article>
            ))}
          </div>
        </div>
      </section>

      <hr className="protocol-rule container" aria-hidden="true" />

      {/* CAPABILITY MATRIX */}
      <section style={{ paddingBlock: "var(--tt-space-7)" }}>
        <div className="container">
          <span className="eyebrow" style={{ marginBottom: "var(--tt-space-4)", display: "inline-flex" }}>What supports what</span>
          <h2 style={{ marginTop: "var(--tt-space-2)" }}>Capability matrix.</h2>
          <p style={{ color: "var(--tt-text-muted)", maxWidth: "62ch" }}>
            The core rows are deliberately uniform — a document that one library accepts, all {numberWord(libs.length)} accept, and <code>check-bindings</code> fails the build if they diverge. The transport rows are where the libraries genuinely differ: <strong>{transportSummary}</strong>. Every library carries the transport seam, so a binding can be written against any of them.
          </p>

          <div style={{ overflowX: "auto", marginTop: "var(--tt-space-6)", border: "1px solid var(--tt-border)", background: "var(--tt-surface-elev)" }}>
            <table style={{ borderCollapse: "collapse", width: "100%", minWidth: "42rem" }}>
              <thead>
                <tr>
                  <th style={{ textAlign: "left", padding: "var(--tt-space-4)", fontFamily: "var(--tt-font-mono)", fontSize: "var(--tt-text-xs)", letterSpacing: "0.06em", textTransform: "uppercase", color: "var(--tt-text-muted)", fontWeight: 400 }}>
                    Capability
                  </th>
                  {libs.map(lib => (
                    <th key={lib.id} style={{ padding: "var(--tt-space-4)", textAlign: "center", fontFamily: "var(--tt-font-mono)", fontSize: "var(--tt-text-xs)", letterSpacing: "0.06em", textTransform: "uppercase", color: accentText(lib.accent), fontWeight: 400, whiteSpace: "nowrap" }}>
                      {lib.language}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {groups.map(group => (
                  <React.Fragment key={group}>
                    <tr>
                      <td
                        colSpan={libs.length + 1}
                        style={{
                          padding: "var(--tt-space-4) var(--tt-space-4) var(--tt-space-2)",
                          borderTop: "1px solid var(--tt-border)",
                          fontFamily: "var(--tt-font-mono)",
                          fontSize: "var(--tt-text-xs)",
                          letterSpacing: "0.08em",
                          textTransform: "uppercase",
                          color: "var(--tt-text-muted)",
                          background: "var(--tt-surface)",
                        }}
                      >
                        {group}
                      </td>
                    </tr>
                    {caps.filter(c => c.group === group).map(cap => {
                      const link = cap.binding ? bindingHref(cap.binding) : null;
                      return (
                        <tr key={cap.id}>
                          <th scope="row" style={{ textAlign: "left", padding: "var(--tt-space-3) var(--tt-space-4)", borderTop: "1px solid var(--tt-border)", fontWeight: 400, verticalAlign: "top" }}>
                            <div>
                              {link ? (
                                <a href={`/binding/${link.slug}/${link.version}`} onClick={(e) => { e.preventDefault(); setRoute({ name: "binding", slug: link.slug, version: link.version }); }}>
                                  {cap.label}
                                </a>
                              ) : cap.label}
                            </div>
                            <div style={{ color: "var(--tt-text-muted)", fontSize: "var(--tt-text-sm)", marginTop: "var(--tt-space-1)", maxWidth: "46ch" }}>
                              {linkifySpec(cap.note, setRoute)}
                            </div>
                          </th>
                          {libs.map(lib => {
                            const supported = has(lib, cap.id);
                            const impl = (lib.transports || {})[cap.id];
                            const found = !supported ? (lib.foundations || {})[cap.id] : null;
                            const pkgLabel = { fontFamily: "var(--tt-font-mono)", fontSize: "var(--tt-text-xs)", color: "var(--tt-text-muted)", marginTop: "var(--tt-space-1)", whiteSpace: "nowrap" };
                            return (
                              <td key={lib.id} style={cellStyle}>
                                {supported && impl && impl.unreleased ? (
                                  <React.Fragment>
                                    <span aria-label={`${lib.language}: built, not yet released — ${impl.unreleased}`} title={`Built, not yet released — ${impl.unreleased}`} style={{ color: accentText(lib.accent), fontSize: "1.1em" }}>○</span>
                                    <div style={pkgLabel}>{impl.package}</div>
                                  </React.Fragment>
                                ) : supported ? (
                                  <React.Fragment>
                                    <span aria-label={`${lib.language}: ships`} title={`${lib.language}: ships`} style={{ color: accentText(lib.accent), fontSize: "1.1em" }}>●</span>
                                    {impl && <div style={pkgLabel}>{impl.package}</div>}
                                  </React.Fragment>
                                ) : found ? (
                                  <React.Fragment>
                                    <span aria-label={`${lib.language}: not built yet — could be built on ${found.package}`} title={`Not built yet — could be built on ${found.package}`} style={{ color: accentText(lib.accent), fontSize: "1.1em" }}>◐</span>
                                    <div style={pkgLabel}>
                                      <a href={found.url} target="_blank" rel="noreferrer" style={{ color: "var(--tt-text-muted)" }}>{found.package}</a>
                                    </div>
                                  </React.Fragment>
                                ) : (
                                  <span aria-label={`${lib.language}: not available`} title={`${lib.language}: not available`} style={{ color: "var(--tt-border)" }}>—</span>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>

          <div style={{ display: "flex", gap: "var(--tt-space-6)", flexWrap: "wrap", marginTop: "var(--tt-space-4)", fontSize: "var(--tt-text-sm)", color: "var(--tt-text-muted)" }}>
            <span><span style={{ color: "var(--tt-accent)" }} aria-hidden="true">●</span> &nbsp;Ships — install it today</span>
            <span><span style={{ color: "var(--tt-accent)" }} aria-hidden="true">○</span> &nbsp;Built and tested here, not yet released</span>
            <span><span style={{ color: "var(--tt-accent)" }} aria-hidden="true">◐</span> &nbsp;Not built yet — a published package exists to build it on</span>
            <span><span style={{ color: "var(--tt-border)" }}>—</span> &nbsp;Neither</span>
          </div>

          <p style={{ color: "var(--tt-text-muted)", marginTop: "var(--tt-space-5)", fontSize: "var(--tt-text-sm)", maxWidth: "62ch" }}>
            A half circle is <strong>evidence, not a roadmap</strong>. It means a published package in that language already provides the underlying protocol — named beneath the mark, and linked so you can check — so a binding is a matter of writing the adapter rather than implementing the protocol. It does not mean anyone has committed to building it.
          </p>
          <p style={{ color: "var(--tt-text-muted)", fontSize: "var(--tt-text-sm)", maxWidth: "62ch" }}>
            An open circle is a binding built and tested in this repository whose release waits on a dependency; the mark's label names which. A dash means neither a shipped binding nor a known foundation. And where a library ships no Data Integrity verifier, the <code>ProofVerifier</code> seam is still there and you supply the backend — deliberately, because the cryptosuite is the consumer's choice rather than the framework's.
          </p>
        </div>
      </section>

      <hr className="protocol-rule container" aria-hidden="true" />

      {/* CONFORMANCE */}
      <section style={{ paddingBlock: "var(--tt-space-7)" }}>
        <div className="container">
          <span className="eyebrow" style={{ marginBottom: "var(--tt-space-4)", display: "inline-flex" }}>Why the core rows are identical</span>
          <h2 style={{ marginTop: "var(--tt-space-2)" }}>The libraries are checked against each other.</h2>
          <p style={{ color: "var(--tt-text-muted)", maxWidth: "62ch" }}>
            Each library is generated by its own generator, with its own <code>$ref</code> inliner and its own reading of a specification's front matter. That duplication is deliberate: a build step compares every specification's declared policy and shipped schema across all four, so a mistake in one generator shows up as a disagreement with the other three rather than as output that is consistently wrong and consistently clean.
          </p>
          <p style={{ color: "var(--tt-text-muted)", maxWidth: "62ch" }}>
            The hand-written §7.2 pipelines are held together the same way — each mirrors the others check for check, with the same test set in four languages, because two reference implementations that disagree about what conforms are worse than one.
          </p>
        </div>
      </section>
    </React.Fragment>
  );
}

/* The Rust deep dive, at /implementations/rust.
 *
 * This page used to BE /implementations, titled "trust-tasks for Rust." — which
 * was accurate when Rust was the only library and became a quiet lie once
 * TypeScript, Go and Dart shipped: the nav said "Implementations" and the page
 * described one. /implementations is now the index across all four, and this is
 * what it links to for the workspace that has the transports.
 */
function RustImplementationPage({ setRoute }) {
  const accent = (c) => `var(--tt-${c})`;

  const crates = [
    {
      name: "trust-tasks",
      accent: "navy",
      role: "Facade · start here",
      tagline: "One dependency line for the whole framework.",
      summary:
        "The front door. The framework ships as independently-versioned crates because each transport binding drags in a different and heavy dependency tree, and you should only pay for the one you use. This crate re-exports the rest behind Cargo features, so you pick a transport rather than a set of version numbers. Everything in it is a `pub use` — dropping the facade later is a find-and-replace, not a migration.",
      bullets: [
        "features = [\"tsp\"] / [\"https\"] / [\"didcomm\"] / [\"didcomm-v1\"]",
        "features = [\"proof-affinidi\"] — W3C Data Integrity verification",
        "features = [\"ceremony\"], [\"capability-client\"]",
        "trust_tasks::TrustTask IS trust_tasks_rs::TrustTask",
      ],
      repo: "https://github.com/trustoverip/dtgwg-trust-tasks-tf/tree/main/trust-tasks",
    },
    {
      name: "trust-tasks-tsp",
      accent: "sky",
      role: "TSP binding · preferred transport",
      tagline: "pack/unpack over ToIP Trust Spanning Protocol.",
      summary:
        "The preferred transport binding — a ToIP Trust Spanning Protocol (TSP) binding built on affinidi-tsp. pack_trust_task seals a TrustTask into a TSP 1.0 message, signed by the sender's VID and sealed to the recipient with the sender's VID inside the payload; unpack_trust_task returns the document together with a TspHandler whose authenticated peer is the verified VID_sndr — the framework's §4.8.1 transport-authenticated identity. Direct, nested, and routed carriage are all supported. It implements binding tsp/0.3 and refuses a peer still on a TSP draft as TspError::UnsupportedTspVersion.",
      bullets: [
        "pack_trust_task / unpack_trust_task helpers",
        "pack_trust_task_nested — metadata privacy sealed to the final recipient",
        "pack_trust_task_routed — relay through one or more intermediaries",
        "TspHandler maps the authenticated VID_sndr → transport peer",
        "Envelope type: https://trusttasks.org/binding/tsp/0.1/envelope",
      ],
      repo: "https://github.com/trustoverip/dtgwg-trust-tasks-tf/tree/main/trust-tasks-tsp",
    },
    {
      name: "trust-tasks-rs",
      accent: "violet",
      role: "Core library",
      tagline: "Framework primitives, types, dispatcher.",
      summary:
        "The reference implementation of SPEC.md §4–§11 — TrustTask<P> envelopes, TypeUri parser, Proof/ProofVerifier traits, the typed error pipeline, TransportHandler with §4.8.1 identity precedence baked in, a discovery module, and the runtime that generated payload modules plug into. It also still ships a prebuilt module for every registry spec version published before 28 November 2026, deprecated in favour of generating the ones you pin with trust-tasks-build; newer versions are generated only that way.",
      bullets: [
        "TrustTask<P>, TypeUri, Proof, RejectReason, ErrorPayload",
        "TransportHandler trait + NoopHandler / InMemoryHandler",
        "Dispatcher<R> for typed multi-spec consumers",
        "specs::* — prebuilt payload types for the registry spec versions published before 28 November 2026 (deprecated)",
        "Optional validate feature — JSON Schema check against embedded schemas",
      ],
      repo: "https://github.com/trustoverip/dtgwg-trust-tasks-tf/tree/main/trust-tasks-rs",
    },
    {
      name: "trust-tasks-https",
      accent: "teal",
      role: "HTTPS binding",
      tagline: "Typed server + client over HTTP.",
      summary:
        "An axum-based HttpsServer with a builder API and bearer-token authentication, plus a reqwest-based HttpsClient that produces typed responses or trust-task-error/0.1 documents. Runs the full SPEC §7.2 pipeline per request (resolve_parties → validate_basic → enforce_audience_binding → dispatch → handler) and applies §8.1 routing on rejection.",
      bullets: [
        "HttpsServer builder — .on::<Payload, Response, _>(handler)",
        "Optional discovery wiring — .enable_discovery() snapshots the route table",
        "HttpsClient::send::<Req, Resp>() — typed end-to-end",
        "Bearer auth via pluggable Auth trait; BearerAuth for demos",
        "ClientError separates transport / framework error / non-2xx fallback",
      ],
      repo: "https://github.com/trustoverip/dtgwg-trust-tasks-tf/tree/main/trust-tasks-https",
    },
    {
      name: "trust-tasks-didcomm",
      accent: "coral",
      role: "DIDComm v2.1 binding",
      tagline: "pack/unpack over authcrypt'd JWEs.",
      summary:
        "A DIDComm v2.1 binding on top of affinidi-messaging-didcomm. pack_trust_task wraps a TrustTask in an authcrypt envelope; unpack_trust_task returns the document together with a DidcommHandler whose authenticated peer is the verified sender_kid — the framework's transport-authenticated identity.",
      bullets: [
        "pack_trust_task / unpack_trust_task helpers",
        "DidcommHandler maps verified sender_kid → transport peer",
        "Envelope type: https://trusttasks.org/binding/didcomm/0.1/envelope",
        "Mediator end-to-end test against affinidi-messaging-test-mediator",
      ],
      repo: "https://github.com/trustoverip/dtgwg-trust-tasks-tf/tree/main/trust-tasks-didcomm",
    },
    {
      name: "trust-tasks-didcomm-v1",
      accent: "coral",
      role: "DIDComm v1 binding",
      tagline: "Carriage to Aries-lineage agents.",
      summary:
        "The framework's other DIDComm binding targets v2.1. Credo — and therefore essentially every Aries-lineage wallet — speaks v1 and only v1, so without this there is no way for those stacks to carry a Trust Task at all. Maps the connection's theirDid into the framework's §4.8.1 identity precedence.",
      bullets: [
        "pack_trust_task / unpack_trust_task over the v1 envelope",
        "Connection theirDid → transport-authenticated peer",
        "Built on affinidi-messaging-didcomm-v1",
        "For peers that have not moved to DIDComm v2",
      ],
      repo: "https://github.com/trustoverip/dtgwg-trust-tasks-tf/tree/main/trust-tasks-didcomm-v1",
    },
    {
      name: "trust-tasks-ceremony",
      accent: "amber",
      role: "Trust Ceremony verification",
      tagline: "Receipt checking over a ceremony definition.",
      summary:
        "Verification for the flow layer of SPEC §4.11. A ceremony composes several Trust Tasks into one flow, a trust-ceremony-receipt attests that one enactment of it completed, and this crate checks that attestation — salted step digests, receipt checking, and completion-rule evaluation against the definition.",
      bullets: [
        "Salted per-enactment step digests (§4.11)",
        "Receipt verification against a ceremony definition",
        "Completion-rule evaluation",
        "Independent of trust-tasks-rs — no transport, no envelope",
      ],
      repo: "https://github.com/trustoverip/dtgwg-trust-tasks-tf/tree/main/trust-tasks-ceremony",
    },
    {
      name: "trust-tasks-proof",
      accent: "amber",
      role: "Proof verifiers",
      tagline: "Pluggable ProofVerifier impls behind Cargo features.",
      summary:
        "Umbrella crate hosting concrete ProofVerifier implementations for the framework's seam. The default-enabled `affinidi` feature ships a W3C Data Integrity backend on top of affinidi-data-integrity (EdDSA suites: eddsa-rdfc-2022, eddsa-jcs-2022) plus a CachedDidResolver that bridges affinidi-did-resolver-cache-sdk so did:web / did:webvh / did:peer / did:jwk / did:key all resolve through one adapter. Future backends slot in as siblings under `trust_tasks_proof::<backend>::Verifier`.",
      bullets: [
        "`affinidi` feature (default) — affinidi::Verifier + affinidi::CachedDidResolver",
        "affinidi::Verifier::for_did_key() — offline, no I/O",
        "affinidi::Verifier::with_resolver(...) — pluggable DID resolution",
        "DataIntegrityError → VerificationError → SPEC §8.3 proof_invalid",
        "Round-trip-tested against affinidi-data-integrity's sign path",
      ],
      repo: "https://github.com/trustoverip/dtgwg-trust-tasks-tf/tree/main/trust-tasks-proof",
    },
    {
      name: "trust-tasks-capability-client",
      accent: "violet",
      role: "Capability wire client",
      tagline: "Shared document builders + reply parsing for the capability families.",
      summary:
        "Client-side wire helpers for the capability Trust Task families — governance/capability/* (enable / disable / list a community capability) and git-trust/* (grant / revoke commit-signing trust). It owns the documents, not a transport: builders emit request documents, parse_envelope_document turns an inbound DIDComm-binding envelope into (threadId, document), and the reply classifiers keep a capability producer (a community service) and a management UI from drifting on the contract. Signing stays out — each consumer attaches its own eddsa-jcs-2022 Data Integrity proof.",
      bullets: [
        "build_list_document / build_toggle_document — governance/capability/*",
        "build_git_trust_grant / build_git_trust_revoke — git-trust/*",
        "parse_envelope_document → (threadId, document) over the DIDComm envelope",
        "classify_git_trust_reply / parse_capability_reply — typed inbound replies",
        "No crypto dependency — sign the canonical form with your own signer",
      ],
      repo: "https://github.com/trustoverip/dtgwg-trust-tasks-tf/tree/main/trust-tasks-capability-client",
    },
    {
      name: "trust-tasks-build",
      accent: "teal",
      role: "Consumer-side generator · build.rs",
      tagline: "Types for the tasks you pin, generated at build time.",
      summary:
        "Turns the specification versions an application pins in trust-tasks.lock into Rust modules, from the vendored registry bundles and with no network at build time. Each module holds what the prebuilt one does — the Payload/Response types and builders, the policy constants, EXTENDS, DEPRECATION and ERROR_CODES — because it is the same generator. This is what replaces the deprecated prebuilt modules.",
      bullets: [
        "trust_tasks_build::Config::new().compile() in build.rs",
        "include!(concat!(env!(\"OUT_DIR\"), \"/trust_tasks_generated.rs\"))",
        "Verifies each bundle against the digest the lock pins",
        "Depend on trust-tasks-rs with default-features = false",
      ],
      repo: "https://github.com/trustoverip/dtgwg-trust-tasks-tf/tree/main/trust-tasks-build",
    },
    {
      name: "trust-tasks-cli",
      accent: "amber",
      role: "The trust-tasks command",
      tagline: "Pin, vendor and check the registry bundles you use.",
      summary:
        "Records the tasks an application uses in trust-tasks.toml, resolves them to digests in trust-tasks.lock, vendors each bundle verified by digest, and checks all three offline in CI. trust-tasks generate runs the generator for Rust, TypeScript, Go or Dart over the lock.",
      bullets: [
        "trust-tasks add / remove / update / list",
        "trust-tasks check — offline, for CI",
        "trust-tasks generate --lang <rs|ts|go|dart>",
        "cargo install trust-tasks-cli",
      ],
      repo: "https://github.com/trustoverip/dtgwg-trust-tasks-tf/tree/main/trust-tasks-cli",
    },
  ];

  // No version numbers: `cargo add` resolves the current one, and a pinned
  // literal here went stale the moment the workspace moved past 0.2 — this
  // snippet still claimed "0.2" at 0.21.
  const cargoToml = `# The facade re-exports every crate behind a feature, so you pick a
# transport rather than a set of version numbers. TSP is preferred.
cargo add trust-tasks --features tsp,proof-affinidi

# Or depend on the crates directly:
cargo add trust-tasks-rs
cargo add trust-tasks-tsp        # preferred transport binding
cargo add trust-tasks-https
cargo add trust-tasks-didcomm
cargo add trust-tasks-didcomm-v1

# Optional: W3C Data Integrity proof verification. The default feature
# pulls in the Affinidi backend; use --no-default-features for a bare
# umbrella ready to receive other backends.
cargo add trust-tasks-proof`;

  const loopbackSnippet = `use std::time::SystemTime;
use trust_tasks_rs::{
    handlers::InMemoryHandler, issued_at_now, RejectReason, TransportHandler, TrustTask,
    TypeUri,
};

const AUTHORITY:  &str = "did:web:org.example";
const MAINTAINER: &str = "did:web:maintainer.example";

// Both ends know who they are; the in-memory handler conveys this as
// transport-authenticated identity.
let producer = InMemoryHandler::new().with_local(AUTHORITY).with_peer(MAINTAINER);
let consumer = InMemoryHandler::new().with_local(MAINTAINER).with_peer(AUTHORITY);

// Producer issues an acl/change-role/0.1 request.
let mut request = TrustTask::new(
    "req-001",
    TypeUri::canonical("acl/change-role", 0, 1)?,
    AclChangeRole { /* payload */ },
);
request.issuer    = Some(AUTHORITY.into());
request.recipient = Some(MAINTAINER.into());
request.issued_at = Some(issued_at_now()); // whole seconds, UTC
producer.prepare_outbound(&mut request);

// Consumer applies §4.8.1 + §7.2 and either responds or rejects.
let resolved = consumer.resolve_parties(&request)
    .map_err(|e| request.reject_with("err-001", RejectReason::from(e)))?;
request.validate_basic(SystemTime::now(), MAINTAINER)
    .map_err(|reason| request.reject_with("err-001", reason))?;

let response = request.respond_with("resp-001", ChangeRoleResponse { /* ... */ });`;

  const httpsServerSnippet = `use trust_tasks_https::{BearerAuth, HttpsServer};
use trust_tasks_rs::specs::acl::{grant, revoke};

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    let auth = BearerAuth::from_pairs([
        ("alice", "did:web:alice.example"),
        ("bob",   "did:web:bob.example"),
    ]);

    let server = HttpsServer::builder()
        .local_vid("did:web:maintainer.example")
        .with_auth(auth)
        .on::<grant::v0_1::Payload, grant::v0_1::Response, _>(|req, ctx| {
            // Typed payload, authenticated sender in ctx.
            Ok(grant::v0_1::Response { entry: req.payload.entry.clone() })
        })
        .on::<revoke::v0_1::Payload, revoke::v0_1::Response, _>(|req, _ctx| {
            Ok(revoke::v0_1::Response { entry: None })
        })
        .enable_discovery()    // serves trust-task-discovery/0.1 on the same endpoint
        .build();

    server.serve("127.0.0.1:3000").await?;
    Ok(())
}`;

  const httpsClientSnippet = `use trust_tasks_https::{ClientError, HttpsClient};
use trust_tasks_rs::{specs::acl::grant::v0_1 as grant, TrustTask};

let client = HttpsClient::builder()
    .server_url("http://localhost:3000")
    .server_vid("did:web:maintainer.example")
    .my_vid("did:web:alice.example")
    .my_token("alice")
    .build()?;

let request = TrustTask::for_payload(
    format!("urn:uuid:{}", uuid::Uuid::new_v4()),
    grant::Payload { /* ... */ },
);

match client.send::<grant::Payload, grant::Response>(request).await {
    Ok(resp) => { /* typed response */ }
    Err(ClientError::TrustTaskError { http_status, error }) => {
        // Framework trust-task-error/0.1 with typed code + retryable flag.
    }
    Err(other) => return Err(other.into()),
}`;

  const didcommSnippet = `use affinidi_messaging_didcomm::{identity::PrivateIdentity, DIDCommAgent};
use trust_tasks_didcomm::{pack_trust_task, unpack_trust_task};
use trust_tasks_rs::{specs::acl::grant::v0_1 as grant, TransportHandler, TrustTask};

// 1. Two fresh peer identities; cross-register them.
let alice = PrivateIdentity::generate("did:peer:alice");
let bob   = PrivateIdentity::generate("did:peer:bob");
let mut alice_agent = DIDCommAgent::new();
alice_agent.add_identity(alice.clone());
alice_agent.add_peer(bob.to_resolved());

// 2. Alice packs an acl/grant request as an authcrypt'd JWE.
let request = TrustTask::for_payload("urn:uuid:...", grant::Payload { /* ... */ });
let wire = pack_trust_task(&request, &alice_agent, &alice.did, &bob.did)?;

// 3. Bob unpacks; handler.peer() is the verified sender_kid.
let (received, handler) = unpack_trust_task::<grant::Payload>(
    &wire, &bob_agent, Some(&alice.did),
)?;
let resolved = handler.resolve_parties(&received)?;
received.validate_basic(std::time::SystemTime::now(), &bob.did)?;
received.enforce_audience_binding()?;`;

  const proofSnippet = `use trust_tasks_proof::affinidi::Verifier;
use trust_tasks_rs::ProofVerifier;

// did:key only — offline, no I/O. Good for tests and self-issued documents.
let verifier = Verifier::for_did_key();
verifier.verify(&inbound_doc).await?;

// For did:web / did:webvh / did:peer / did:jwk, plug in the resolver cache:
use std::sync::Arc;
use affinidi_did_resolver_cache_sdk::{config::DIDCacheConfigBuilder, DIDCacheClient};
use trust_tasks_proof::affinidi::CachedDidResolver;

let client   = DIDCacheClient::new(DIDCacheConfigBuilder::default().build()).await?;
let resolver = Arc::new(CachedDidResolver::new(Arc::new(client)));
let verifier = Verifier::with_resolver(resolver);`;

  const tspSnippet = `use affinidi_tsp::PrivateVid;
use trust_tasks_rs::{specs::acl::grant::v0_1 as grant, TransportHandler, TrustTask};
use trust_tasks_tsp::{pack_trust_task, unpack_trust_task};

// 1. Two parties, each with their own VID + keys.
let alice = PrivateVid::generate("did:example:alice");
let bob   = PrivateVid::generate("did:example:bob");

// 2. Alice seals an acl/grant request into a TSP message for bob.
let mut doc = TrustTask::for_payload("urn:uuid:...", grant::Payload { /* ... */ });
doc.issuer    = Some(alice.id.clone());
doc.recipient = Some(bob.id.clone());
let wire = pack_trust_task(&doc, &alice, &bob.to_resolved())?;

// 3. Bob opens it; handler.peer() is the authenticated VID_sndr.
let (received, handler) = unpack_trust_task::<grant::Payload>(
    &wire, &bob, &alice.to_resolved(),
)?;
let resolved = handler.resolve_parties(&received)?;     // §4.8.1 cross-check

// For metadata privacy / routing, seal to the final recipient instead:
//   pack_trust_task_nested(&doc, &alice, &intermediary, &bob.to_resolved())?
//   pack_trust_task_routed(&doc, &alice, &bob.to_resolved(), &hops)?`;

  return (
    <React.Fragment>
      <PageHero
        eyebrow="Reference implementation · Rust"
        title="trust-tasks for Rust."
        lede="A reference Rust implementation of the Trust Tasks framework — published crates covering the framework envelope, the TSP, HTTPS, DIDComm v2 and DIDComm v1 transport bindings, a W3C Data Integrity proof verifier, Trust Ceremony helpers, a shared capability wire client, and the consumer-side generator and CLI that turn the registry bundles an application pins into typed payload modules."
      >
        <div style={{ display: "flex", gap: "var(--tt-space-3)", flexWrap: "wrap", marginTop: "var(--tt-space-4)" }}>
          <a className="btn btn--primary" href="https://github.com/trustoverip/dtgwg-trust-tasks-tf" target="_blank" rel="noreferrer">Source on GitHub →</a>
          <a className="btn btn--ghost" href="/implementations" onClick={(e) => { e.preventDefault(); setRoute({ name: "implementations" }); }}>← All reference libraries</a>
          <a className="btn btn--ghost" href="/specification" onClick={(e) => { e.preventDefault(); setRoute({ name: "specification" }); }}>Read the framework specification →</a>
        </div>
      </PageHero>

      {/* CRATE OVERVIEW */}
      <section style={{ paddingBlock: "var(--tt-space-7)" }}>
        <div className="container">
          <span className="eyebrow" style={{ marginBottom: "var(--tt-space-4)", display: "inline-flex" }}>Workspace at a glance</span>
          <h2 style={{ marginTop: "var(--tt-space-2)" }}>{capitalized(numberWord(crates.length))} published crates.</h2>
          <p style={{ color: "var(--tt-text-muted)", maxWidth: "60ch" }}>
            Each crate is independently usable. <code>trust-tasks-tsp</code> is the preferred
            transport binding; the core <code>trust-tasks-rs</code> library underpins every
            binding and proof verifier.
          </p>

          <div style={{ display: "flex", flexDirection: "column", gap: "var(--tt-space-4)", marginTop: "var(--tt-space-6)" }}>
            {crates.map(c => (
              <article
                key={c.name}
                style={{
                  border: "1px solid var(--tt-border)",
                  borderLeft: `3px solid ${accent(c.accent)}`,
                  padding: "var(--tt-space-5) var(--tt-space-6)",
                  background: "var(--tt-surface-elev)",
                }}
              >
                <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: "var(--tt-space-4)", flexWrap: "wrap", marginBottom: "var(--tt-space-3)" }}>
                  <div>
                    <div style={{ fontFamily: "var(--tt-font-mono)", fontSize: "var(--tt-text-xs)", letterSpacing: "0.06em", textTransform: "uppercase", color: accentText(c.accent), marginBottom: "var(--tt-space-1)" }}>
                      {c.role}
                    </div>
                    <h3 style={{ margin: 0, fontFamily: "var(--tt-font-mono)" }}>{c.name}</h3>
                    <div style={{ fontFamily: "var(--tt-font-serif, var(--tt-font-display))", fontStyle: "italic", color: "var(--tt-text-muted)", marginTop: "var(--tt-space-1)" }}>
                      {c.tagline}
                    </div>
                  </div>
                  <a href={c.repo} target="_blank" rel="noreferrer" style={{ fontFamily: "var(--tt-font-mono)", fontSize: "var(--tt-text-xs)", letterSpacing: "0.06em", textTransform: "uppercase", color: accentText(c.accent), borderBottom: 0, whiteSpace: "nowrap" }}>
                    Source →
                  </a>
                </div>
                <p style={{ color: "var(--tt-text-muted)", marginTop: 0 }}>{linkifySpec(c.summary, setRoute)}</p>
                <ul style={{ margin: "var(--tt-space-3) 0 0", paddingLeft: "1.1em", color: "var(--tt-text-muted)", lineHeight: 1.7 }}>
                  {c.bullets.map(b => <li key={b}>{linkifySpec(b, setRoute)}</li>)}
                </ul>
              </article>
            ))}
          </div>

          <p style={{ color: "var(--tt-text-muted)", marginTop: "var(--tt-space-5)", fontSize: "var(--tt-text-sm)" }}>
            <b style={{ color: "var(--tt-text)" }}>trust-tasks-codegen</b> — internal-only build tool that reads <code>specs/&lt;slug&gt;/&lt;version&gt;/payload.schema.json</code>, runs each through <a href="https://crates.io/crates/typify" target="_blank" rel="noreferrer">typify</a>, and writes per-spec Rust modules into <code>trust-tasks-rs/src/specs/</code>. Output is committed; a CI gate runs the generator and <code>git diff --exit-code</code> to prevent drift. You don't depend on this crate directly — it refreshes the prebuilt (deprecated) tree; an application generates its own with trust-tasks-build.
          </p>
        </div>
      </section>

      <hr className="protocol-rule container" aria-hidden="true" />

      {/* QUICKSTART */}
      <section style={{ paddingBlock: "var(--tt-space-7)" }}>
        <div className="container">
          <span className="eyebrow">Quickstart</span>
          <h2 style={{ marginTop: "var(--tt-space-2)" }}>Add to your Cargo.toml.</h2>
          <p style={{ color: "var(--tt-text-muted)" }}>
            The crates are published on crates.io. Add the core library plus the transport
            binding(s) you need — <code>trust-tasks-tsp</code> is the preferred binding.
            The crates version over their own API rather than over the framework, so take
            the current version from crates.io rather than pinning what this page says.
          </p>
          <CodeBlock json={cargoToml} language="sh" />

          <h2 style={{ marginTop: "var(--tt-space-7)" }}>Minimal loopback: producer ↔ consumer in-process.</h2>
          <p style={{ color: "var(--tt-text-muted)" }}>
            The example below uses <code>InMemoryHandler</code> to convey transport-authenticated identity without an actual transport.
            It exercises both branches of SPEC <SpecRef section="4.4.1" setRoute={setRoute}>§4.4.1</SpecRef> — success and rejection — and applies the <SpecRef section="4.8.1" setRoute={setRoute}>§4.8.1</SpecRef> / <SpecRef section="7.2" setRoute={setRoute}>§7.2</SpecRef> pipeline.
            See <a href="https://github.com/trustoverip/dtgwg-trust-tasks-tf/blob/main/trust-tasks-rs/examples/loopback.rs" target="_blank" rel="noreferrer"><code>trust-tasks-rs/examples/loopback.rs</code></a> for the full file (runs with <code>cargo run --example loopback -p trust-tasks-rs</code>).
          </p>
          <CodeBlock json={loopbackSnippet} language="rust" />
        </div>
      </section>

      <hr className="protocol-rule container" aria-hidden="true" />

      {/* TSP BINDING — preferred transport */}
      <section style={{ paddingBlock: "var(--tt-space-7)" }}>
        <div className="container">
          <span className="eyebrow">Trust Spanning Protocol transport · preferred</span>
          <h2 style={{ marginTop: "var(--tt-space-2)" }}>Sealed over ToIP TSP.</h2>
          <p style={{ color: "var(--tt-text-muted)" }}>
            The preferred transport binding. <code>pack_trust_task</code> seals a <code>TrustTask</code> into a <a href="https://trustoverip.github.io/tswg-tsp-specification/" target="_blank" rel="noreferrer">ToIP Trust Spanning Protocol</a> message
            — TSP 1.0, signed by the sender's VID and sealed to the recipient with the sender's VID inside the payload. <code>unpack_trust_task</code> returns the document together with a
            <code>TspHandler</code> whose authenticated peer is the verified <code>VID_sndr</code> — exactly what the framework's
            <SpecRef section="4.8.1" setRoute={setRoute}>§4.8.1</SpecRef> precedence rule consumes. Built on <a href="https://crates.io/crates/affinidi-tsp" target="_blank" rel="noreferrer"><code>affinidi-tsp</code></a>;
            <code>pack_trust_task_nested</code> and <code>pack_trust_task_routed</code> add metadata-private and intermediary-relayed carriage per the <a href="/binding/tsp/0.3" onClick={(e) => { e.preventDefault(); setRoute({ name: "binding", slug: "tsp", version: "0.3" }); }}>tsp/0.3 binding</a>.
          </p>
          <CodeBlock json={tspSnippet} language="rust" />

          <p style={{ color: "var(--tt-text-muted)", marginTop: "var(--tt-space-4)", fontSize: "var(--tt-text-sm)" }}>
            Run the full in-process example: <code>cargo run -p trust-tasks-tsp --example local_roundtrip</code>.
          </p>
        </div>
      </section>

      <hr className="protocol-rule container" aria-hidden="true" />

      {/* HTTPS BINDING */}
      <section style={{ paddingBlock: "var(--tt-space-7)" }}>
        <div className="container">
          <span className="eyebrow">HTTPS transport</span>
          <h2 style={{ marginTop: "var(--tt-space-2)" }}>Typed server and client.</h2>
          <p style={{ color: "var(--tt-text-muted)" }}>
            <code>HttpsServer</code> exposes a single <code>POST /trust-tasks</code> endpoint, runs the full SPEC <SpecRef section="7.2" setRoute={setRoute}>§7.2</SpecRef> pipeline per request,
            and routes by canonical Type URI. Handlers receive a typed <code>TrustTask&lt;Payload&gt;</code> and return either a typed
            response or a <code>RejectReason</code> that maps to a <code>trust-task-error/0.1</code> document with <SpecRef section="8.1" setRoute={setRoute}>§8.1</SpecRef> routing applied.
          </p>
          <CodeBlock json={httpsServerSnippet} language="rust" />

          <h3 style={{ marginTop: "var(--tt-space-6)" }}>Client side.</h3>
          <p style={{ color: "var(--tt-text-muted)" }}>
            <code>HttpsClient::send::&lt;Req, Resp&gt;()</code> returns a typed response; <code>ClientError</code> distinguishes
            transport-level failures from framework <code>trust-task-error/0.1</code> documents from untyped non-2xx fallbacks.
          </p>
          <CodeBlock json={httpsClientSnippet} language="rust" />

          <p style={{ color: "var(--tt-text-muted)", marginTop: "var(--tt-space-4)", fontSize: "var(--tt-text-sm)" }}>
            Pair the two examples: <code>cargo run -p trust-tasks-https --example server_demo</code> in one terminal,
            then <code>cargo run -p trust-tasks-https --example client_demo</code> in another.
          </p>
        </div>
      </section>

      <hr className="protocol-rule container" aria-hidden="true" />

      {/* DIDCOMM BINDING */}
      <section style={{ paddingBlock: "var(--tt-space-7)" }}>
        <div className="container">
          <span className="eyebrow">DIDComm v2.1 transport</span>
          <h2 style={{ marginTop: "var(--tt-space-2)" }}>Authcrypt'd over JWEs.</h2>
          <p style={{ color: "var(--tt-text-muted)" }}>
            <code>pack_trust_task</code> wraps a <code>TrustTask</code> in a DIDComm v2.1 authcrypt envelope.
            <code>unpack_trust_task</code> returns the document together with a <code>DidcommHandler</code> whose
            authenticated peer is the verified <code>sender_kid</code> — exactly what the framework's
            <SpecRef section="4.8.1" setRoute={setRoute}>§4.8.1</SpecRef> precedence rule consumes. Full mediator-routed flow is covered by the crate's
            <code>mediator_e2e.rs</code> integration test.
          </p>
          <CodeBlock json={didcommSnippet} language="rust" />

          <p style={{ color: "var(--tt-text-muted)", marginTop: "var(--tt-space-4)", fontSize: "var(--tt-text-sm)" }}>
            Run the full in-process example: <code>cargo run -p trust-tasks-didcomm --example local_roundtrip</code>.
          </p>
        </div>
      </section>

      <hr className="protocol-rule container" aria-hidden="true" />

      {/* PROOF VERIFICATION */}
      <section style={{ paddingBlock: "var(--tt-space-7)" }}>
        <div className="container">
          <span className="eyebrow">Proof verification</span>
          <h2 style={{ marginTop: "var(--tt-space-2)" }}>W3C Data Integrity via Affinidi.</h2>
          <p style={{ color: "var(--tt-text-muted)" }}>
            The core <code>trust-tasks-rs</code> crate intentionally ships <em>no</em> cryptosuites — verification
            is a trait seam. <code>trust-tasks-proof</code> is the umbrella that hosts concrete implementations behind Cargo features;
            its default-enabled <code>affinidi</code> feature exposes <code>trust_tasks_proof::affinidi::Verifier</code>,
            backed by <a href="https://crates.io/crates/affinidi-data-integrity" target="_blank" rel="noreferrer"><code>affinidi-data-integrity</code></a> for EdDSA cryptosuites
            (<code>eddsa-rdfc-2022</code>, <code>eddsa-jcs-2022</code>) and a <code>CachedDidResolver</code> adapter that
            covers <code>did:web</code>, <code>did:webvh</code>, <code>did:peer</code>, <code>did:jwk</code>, and <code>did:key</code>.
          </p>
          <CodeBlock json={proofSnippet} language="rust" />

          <p style={{ color: "var(--tt-text-muted)", marginTop: "var(--tt-space-4)", fontSize: "var(--tt-text-sm)" }}>
            All <code>DataIntegrityError</code> variants map cleanly into the SPEC <SpecRef section="8.3" setRoute={setRoute}>§8.3</SpecRef> <code>proof_invalid</code> standard code path.
          </p>
        </div>
      </section>

      <hr className="protocol-rule container" aria-hidden="true" />

      {/* ADDING A SPEC */}
      <section style={{ paddingBlock: "var(--tt-space-7)" }}>
        <div className="container">
          <span className="eyebrow">Extending the library</span>
          <h2 style={{ marginTop: "var(--tt-space-2)" }}>Adding your own Trust Task spec.</h2>
          <p style={{ color: "var(--tt-text-muted)" }}>
            Drop a <code>specs/&lt;slug&gt;/&lt;version&gt;/payload.schema.json</code> + <code>spec.md</code> into the registry,
            then run the codegen:
          </p>
          <CodeBlock
            json={`cargo run -p trust-tasks-codegen
git diff --exit-code trust-tasks-rs/src/specs   # CI gate: codegen is idempotent`}
            language="bash"
          />
          <p style={{ color: "var(--tt-text-muted)", marginTop: "var(--tt-space-4)" }}>
            The generator walks <code>specs/</code>, normalises <code>$defs</code> → <code>definitions</code> for typify,
            emits one module per <code>(slug, version)</code>, and harvests <code>## Request</code> / <code>## Response</code>
            JSON code fences from the prose into a <code>#[cfg(test)] mod conformance</code> per module. Front matter
            (e.g. <code>bearer: true</code>) is reflected in trait impls (<code>const IS_BEARER: bool = true;</code>).
          </p>
        </div>
      </section>

      {/* STATUS */}
      <section style={{ paddingBlock: "var(--tt-space-7)", borderTop: "1px solid var(--tt-line)" }}>
        <div className="container">
          <span className="eyebrow">Status</span>
          <h2 style={{ marginTop: "var(--tt-space-2)" }}>Draft.</h2>
          <p style={{ color: "var(--tt-text-muted)" }}>
            The crates track framework <code>0.2</code>, with versions in the <code>0.2.x</code> line. Neither the framework nor the
            implementation has gone through external review yet — interfaces and on-the-wire behaviour are subject
            to change. The repository ships full unit + integration suites across the workspace,
            a CI matrix on stable Rust (MSRV 1.95), and runnable examples for every binding.
          </p>
          <div style={{ marginTop: "var(--tt-space-5)", display: "flex", gap: "var(--tt-space-3)", flexWrap: "wrap" }}>
            <a className="btn btn--primary" href="https://github.com/trustoverip/dtgwg-trust-tasks-tf" target="_blank" rel="noreferrer">Open the repository →</a>
            <a className="btn btn--ghost" href="/registry" onClick={(e) => { e.preventDefault(); setRoute({ name: "registry" }); }}>Browse the registry →</a>
            <a className="btn btn--ghost" href="/ecosystem" onClick={(e) => { e.preventDefault(); setRoute({ name: "ecosystem" }); }}>See the ecosystem →</a>
          </div>
        </div>
      </section>
    </React.Fragment>
  );
}

/* ============================================================
   BINDINGS — transport-binding hub + per-binding detail page
   ============================================================ */
function BindingsPage({ setRoute }) {
  // One card per binding slug — the latest version. Superseded versions stay
  // reachable from the detail page's version switcher, the same way the
  // registry and shared-schema hubs collapse their version lines.
  const bindings = latestPerSlug(window.TT_BINDINGS || []);
  const accent = (c) => `var(--tt-${c})`;

  return (
    <React.Fragment>
      <PageHero
        eyebrow="Transport bindings"
        title="How Trust Tasks travel."
        lede="A transport binding is the integration layer between the framework's transport-agnostic semantics and a particular wire. Each binding specifies its identity-mapping rules, error mapping, and (where the transport needs one) envelope grammar — so the framework's validation pipeline stays the same regardless of the transport carrying the document."
      >
        <div style={{ display: "flex", gap: "var(--tt-space-3)", flexWrap: "wrap", marginTop: "var(--tt-space-4)" }}>
          <a className="btn btn--ghost" href="/specification" onClick={(e) => { e.preventDefault(); setRoute({ name: "specification" }); }}>Read SPEC §9 →</a>
          <a className="btn btn--ghost" href="https://github.com/trustoverip/dtgwg-trust-tasks-tf/tree/main/bindings" target="_blank" rel="noreferrer">Source on GitHub →</a>
        </div>
      </PageHero>

      <section style={{ paddingBlock: "var(--tt-space-7)" }}>
        <div className="container">
          <span className="eyebrow" style={{ marginBottom: "var(--tt-space-4)", display: "inline-flex" }}>Published bindings</span>
          <h2 style={{ marginTop: "var(--tt-space-2)" }}>{bindings.length} {bindings.length === 1 ? "binding" : "bindings"}.</h2>
          <p style={{ color: "var(--tt-text-muted)", maxWidth: "60ch" }}>
            Each entry is a normative document describing how to carry a Trust Task over a specific transport. The list is open — new bindings <strong>MAY</strong> be published independently (<a href="/specification" onClick={(e) => { e.preventDefault(); setRoute({ name: "specification" }); }}>SPEC §9.2</a>).
          </p>

          {bindings.length === 0 ? (
            <div className="tt-empty" style={{ padding: "var(--tt-space-6)", marginTop: "var(--tt-space-5)" }}>
              No transport bindings are currently registered.
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "var(--tt-space-4)", marginTop: "var(--tt-space-6)" }}>
              {bindings.map(b => (
                <a
                  key={b.id}
                  href={`/binding/${b.slug}/${b.version}`}
                  onClick={(e) => { e.preventDefault(); setRoute({ name: "binding", slug: b.slug, version: b.version }); }}
                  style={{
                    border: "1px solid var(--tt-border)",
                    borderLeft: `3px solid ${accent(b.accent)}`,
                    padding: "var(--tt-space-5) var(--tt-space-6)",
                    background: "var(--tt-surface-elev)",
                    textDecoration: "none",
                    color: "inherit",
                    borderBottom: "1px solid var(--tt-border)",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: "var(--tt-space-4)", flexWrap: "wrap", marginBottom: "var(--tt-space-3)" }}>
                    <div>
                      <div style={{ fontFamily: "var(--tt-font-mono)", fontSize: "var(--tt-text-xs)", letterSpacing: "0.06em", textTransform: "uppercase", color: accentText(b.accent), marginBottom: "var(--tt-space-1)" }}>
                        Transport binding · v{b.version}
                      </div>
                      <h3 style={{ margin: 0 }}>{b.title}</h3>
                    </div>
                    <TTStatus status={b.status} />
                  </div>

                  <div style={{ fontFamily: "var(--tt-font-mono)", fontSize: "var(--tt-text-xs)", color: "var(--tt-text-muted)", marginBottom: "var(--tt-space-3)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    <span style={{ color: "var(--tt-text-muted)" }}>Binding URI · </span>
                    <span style={{ color: "var(--tt-text)" }}>{b.bindingURI}</span>
                  </div>
                  {b.envelopeType && (
                    <div style={{ fontFamily: "var(--tt-font-mono)", fontSize: "var(--tt-text-xs)", color: "var(--tt-text-muted)", marginBottom: "var(--tt-space-3)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      <span style={{ color: "var(--tt-text-muted)" }}>Envelope type · </span>
                      <span style={{ color: "var(--tt-text)" }}>{b.envelopeType}</span>
                    </div>
                  )}

                  <p style={{ color: "var(--tt-text-muted)", marginTop: 0, marginBottom: "var(--tt-space-3)" }}>{b.summary}</p>

                  {b.implementations && b.implementations.length > 0 && (
                    <div style={{ display: "flex", gap: "var(--tt-space-3)", flexWrap: "wrap", fontFamily: "var(--tt-font-mono)", fontSize: "var(--tt-text-xs)", color: "var(--tt-text-muted)", letterSpacing: "0.06em" }}>
                      <span style={{ textTransform: "uppercase" }}>Implementation{b.implementations.length === 1 ? "" : "s"}:</span>
                      {b.implementations.map(impl => (
                        <span key={impl.name}>{impl.name} ({impl.language})</span>
                      ))}
                    </div>
                  )}
                </a>
              ))}
            </div>
          )}

          <hr className="protocol-rule" aria-hidden="true" style={{ marginTop: "var(--tt-space-7)" }} />

          <h2>Publishing a new binding.</h2>
          <p style={{ color: "var(--tt-text-muted)" }}>
            A transport binding is published as a markdown document under <code>bindings/&lt;slug&gt;/&lt;MAJOR.MINOR&gt;/spec.md</code> in the framework repository,
            following the requirements in <a href="/specification" onClick={(e) => { e.preventDefault(); setRoute({ name: "specification" }); }}>SPEC §9.1</a>. The binding identifier itself lives under
            the <code>/binding/</code> subtree of the framework authority — see <a href="/specification" onClick={(e) => { e.preventDefault(); setRoute({ name: "specification" }); }}>SPEC §9.3</a> for the URI grammar
            and the rule that nothing under <code>/binding/</code> may appear in a Trust Task document's <code>type</code> member.
          </p>
        </div>
      </section>
    </React.Fragment>
  );
}

function BindingSpecPage({ slug, version, setRoute }) {
  const all = window.TT_BINDINGS || [];
  // Strict lookup — no fallback to the first registered binding. The
  // previous behavior silently rendered the wrong spec when a route
  // arrived with no slug (e.g. when the parser failed to recognize a
  // URL form) or with an unknown slug.
  // A versionless /binding/<slug> — which is how the canonical binding URI is
  // often typed — resolves to the latest registered version, not to whichever
  // entry happens to be listed first.
  const binding = version
    ? all.find(b => b.slug === slug && b.version === version)
    : all
      .filter(b => b.slug === slug)
      .sort(byVersionDesc)[0];
  if (!binding) {
    return (
      <section className="container">
        <div className="tt-empty" style={{ padding: "var(--tt-space-6)" }}>
          {all.length === 0 ? (
            <>
              <h1 className="tt-empty__title">No transport bindings are currently registered.</h1>
              Add one under <code>bindings/&lt;slug&gt;/&lt;version&gt;/</code>.
            </>
          ) : (
            <>
              <h1 className="tt-empty__title">No binding registered for <code>{slug || "(missing slug)"}{version ? `/${version}` : ""}</code>.</h1>
              <a href="/bindings" onClick={(e) => { e.preventDefault(); setRoute({ name: "bindings" }); }}>
                See the binding registry →
              </a>
            </>
          )}
        </div>
      </section>
    );
  }
  const accent = (c) => `var(--tt-${c})`;
  const [copied, setCopied] = useS(false);
  const [proseHtml, setProseHtml] = useS("");
  const [proseToc, setProseToc] = useS([]);
  const [proseError, setProseError] = useS(null);
  const [activeSection, setActiveSection] = useS("metadata");

  useE(() => {
    if (!binding.prosePath) {
      setProseError("This binding has no prosePath registered in TT_BINDINGS.");
      return;
    }
    let cancelled = false;
    setProseHtml(""); setProseToc([]); setProseError(null);
    fetch(binding.prosePath, { headers: { "Accept": "text/markdown, text/plain" } })
      .then(r => { if (!r.ok) throw new Error(`Failed to load spec.md (${r.status})`); return r.text(); })
      .then(src => {
        if (cancelled) return;
        const body = stripFrontMatter(src);
        const rawHtml = rewriteProseLinks(ttMarkdown.renderMarkdown(body), binding.prosePath);
        const { html, toc } = injectHeadingIds(rawHtml);
        setProseHtml(html);
        setProseToc(toc);
      })
      .catch(e => { if (!cancelled) setProseError(e.message); });
    return () => { cancelled = true; };
  }, [binding.prosePath]);

  useE(() => {
    if (!proseHtml || !location.hash) return;
    const id = location.hash.slice(1);
    const el = document.getElementById(id);
    if (el) requestAnimationFrame(() => el.scrollIntoView({ block: "start" }));
  }, [proseHtml]);

  useE(() => {
    const ids = ["metadata", ...proseToc.map(t => t.id)];
    const onScroll = () => {
      for (const sid of ids) {
        const el = document.getElementById(sid);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top > 100) { setActiveSection(sid); return; }
      }
      setActiveSection(ids[ids.length - 1]);
    };
    window.addEventListener("scroll", onScroll);
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, [binding.id, proseToc.length]);

  return (
    <section className="container container--wide tt-spec">
      <div>
        <div style={{ marginBottom: "var(--tt-space-4)" }}>
          <span className="tt-spec__num">binding/{binding.slug} · v{binding.version}</span>
        </div>
        <h1 className="tt-spec__title">{binding.title}</h1>
        <p className="lead" style={{ marginBottom: "var(--tt-space-5)" }}>{binding.summary}</p>

        {(() => {
          // Sibling versions of this binding slug, newest first. The hub lists
          // only the latest, so this is the only navigation to the older ones.
          const versions = all
            .filter(b => b.slug === binding.slug)
            .sort(byVersionDesc);
          if (versions.length < 2) return null;
          return (
            <div style={{ marginBottom: "var(--tt-space-5)", fontFamily: "var(--tt-font-mono)", fontSize: "var(--tt-text-sm)" }}>
              <span style={{ color: "var(--tt-text-muted)", textTransform: "uppercase", letterSpacing: "0.06em", fontSize: "var(--tt-text-xs)", marginRight: "var(--tt-space-3)" }}>Versions</span>
              {versions.map((v, i) => (
                <React.Fragment key={v.version}>
                  {i > 0 && <span style={{ color: "var(--tt-text-muted)" }}> · </span>}
                  {v.version === binding.version
                    ? <b>v{v.version}</b>
                    : <a href={`/binding/${v.slug}/${v.version}`} onClick={(e) => { e.preventDefault(); setRoute({ name: "binding", slug: v.slug, version: v.version }); window.scrollTo(0, 0); }}>v{v.version}</a>}
                </React.Fragment>
              ))}
            </div>
          );
        })()}

        <div
          style={{
            display: "flex", alignItems: "stretch",
            border: "1px solid var(--tt-border)",
            borderLeft: `3px solid ${accent(binding.accent)}`,
            background: "var(--tt-surface-elev)",
            marginBottom: "var(--tt-space-4)",
            fontFamily: "var(--tt-font-mono)",
            fontSize: "var(--tt-text-sm)",
          }}
        >
          <div style={{ padding: "var(--tt-space-3) var(--tt-space-4)", borderRight: "1px solid var(--tt-border)", color: "var(--tt-text-muted)", letterSpacing: "0.06em", fontSize: "var(--tt-text-xs)", textTransform: "uppercase", display: "flex", alignItems: "center" }}>Binding URI</div>
          <code style={{ flex: 1, padding: "var(--tt-space-3) var(--tt-space-4)", overflow: "auto", whiteSpace: "nowrap", color: "var(--tt-text)" }}>{binding.bindingURI}</code>
          <button
            type="button"
            onClick={() => copyText(binding.bindingURI).then(ok => { if (!ok) return; setCopied(true); setTimeout(() => setCopied(false), 1400); })}
            style={{ borderLeft: "1px solid var(--tt-border)", background: "transparent", padding: "0 var(--tt-space-4)", fontFamily: "var(--tt-font-mono)", fontSize: "var(--tt-text-xs)", textTransform: "uppercase", letterSpacing: "0.06em", color: copied ? accentText(binding.accent) : "var(--tt-text-muted)", cursor: "pointer" }}
          >
            {copied ? "Copied" : "Copy"}
          </button>
          <span className="sr-only" aria-live="polite">{copied ? "Binding URI copied" : ""}</span>
        </div>

        {binding.envelopeType && (
          <div
            style={{
              display: "flex", alignItems: "stretch",
              border: "1px solid var(--tt-border)",
              background: "var(--tt-surface-elev)",
              marginBottom: "var(--tt-space-6)",
              fontFamily: "var(--tt-font-mono)",
              fontSize: "var(--tt-text-sm)",
            }}
          >
            <div style={{ padding: "var(--tt-space-3) var(--tt-space-4)", borderRight: "1px solid var(--tt-border)", color: "var(--tt-text-muted)", letterSpacing: "0.06em", fontSize: "var(--tt-text-xs)", textTransform: "uppercase", display: "flex", alignItems: "center" }}>Envelope type</div>
            <code style={{ flex: 1, padding: "var(--tt-space-3) var(--tt-space-4)", overflow: "auto", whiteSpace: "nowrap", color: "var(--tt-text)" }}>{binding.envelopeType}</code>
          </div>
        )}

        <div className="tt-spec__banner">
          <span><b>Status</b> &nbsp; <TTStatus status={binding.status} /></span>
          <span><b>Target framework</b> &nbsp; trust-task/0.1</span>
          {binding.implementations && binding.implementations.length > 0 && (
            <span><b>Implementation{binding.implementations.length === 1 ? "" : "s"}</b> &nbsp; {binding.implementations.map((impl, i) => (
              <React.Fragment key={impl.name}>
                {i > 0 && ", "}
                <a href={impl.href} target="_blank" rel="noreferrer">{impl.name}</a>
              </React.Fragment>
            ))}</span>
          )}
        </div>

        <h2 id="metadata">Metadata</h2>
        <dl className="tt-meta-grid">
          <dt>Slug</dt><dd>{binding.slug}</dd>
          <dt>Version</dt><dd>{binding.version}</dd>
          <dt>Binding URI</dt><dd><code style={{ fontFamily: "var(--tt-font-mono)", fontSize: "0.95em" }}>{binding.bindingURI}</code></dd>
          {binding.envelopeType && (<React.Fragment><dt>Envelope type</dt><dd><code style={{ fontFamily: "var(--tt-font-mono)", fontSize: "0.95em" }}>{binding.envelopeType}</code></dd></React.Fragment>)}
          <dt>Status</dt><dd>{binding.status}</dd>
        </dl>

        {proseError && (
          <div className="tt-empty" style={{ padding: "var(--tt-space-5)", margin: "var(--tt-space-5) 0" }}>
            <b>Couldn't load this binding's prose.</b><br />
            {proseError}<br />
            <a href={`https://github.com/trustoverip/dtgwg-trust-tasks-tf/blob/main/bindings/${binding.slug}/${binding.version}/spec.md`} target="_blank" rel="noreferrer">Read it on GitHub →</a>
          </div>
        )}
        {!proseError && !proseHtml && (
          <p style={{ color: "var(--tt-text-muted)" }}>Loading binding specification…</p>
        )}
        {!proseError && proseHtml && (
          <TTProse html={proseHtml} onClick={onProseClick} />
        )}

        <div style={{ marginTop: "var(--tt-space-8)", paddingTop: "var(--tt-space-5)", borderTop: "1px solid var(--tt-line)", display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "var(--tt-space-4)" }}>
          <a href="/bindings" onClick={(e) => { e.preventDefault(); setRoute({ name: "bindings" }); }} className="btn btn--ghost">← Back to bindings</a>
          <a href={`https://github.com/trustoverip/dtgwg-trust-tasks-tf/blob/main/bindings/${binding.slug}/${binding.version}/spec.md`} target="_blank" rel="noreferrer" className="btn btn--ghost">Edit on GitHub →</a>
        </div>
      </div>

      <nav className="tt-spec__sidebar" aria-label="On this page">
        <div className="tt-toc-title">On this page</div>
        <ol className="tt-toc">
          {[{ id: "metadata", text: "Metadata" }, ...proseToc].map(({ id: sid, text }) => (
            <li key={sid}><a href={`#${sid}`} className={activeSection === sid ? "active" : ""}>{text}</a></li>
          ))}
        </ol>
      </nav>
    </section>
  );
}

/* ============================================================
   Ceremonies — index and detail
   ------------------------------------------------------------
   A ceremony definition composes several Trust Tasks into one
   flow. SPEC §6.7 gives it a URI in the /ceremony/ subtree,
   structurally disjoint from /spec/ and /binding/.

   These pages are deliberately modest. Framework 0.4 defines
   where a definition lives, how a step references one, and that
   the reference is by content as well as by name — the *content*
   of a definition is out of scope for that version. So this
   renders the definition's shape rather than claiming to be a
   normative rendering of a format that is not yet specified.
   ============================================================ */

function CeremoniesPage({ setRoute }) {
  const ceremonies = window.TT_CEREMONIES || [];

  return (
    <React.Fragment>
      <PageHero
        eyebrow="Trust Ceremonies"
        title="When one task is not the whole outcome."
        lede="Some outcomes take several Trust Tasks — a governance decision needing endorsements, an onboarding spanning a witness and a registry. A ceremony names such a flow, so that it can be published, reviewed, and evidenced rather than living in each party's application code. Using one is entirely optional: a document without a ceremony member is fully conforming, and a consumer that ignores the member forgoes nothing."
      >
        <div style={{ display: "flex", gap: "var(--tt-space-3)", flexWrap: "wrap", marginTop: "var(--tt-space-4)" }}>
          <a className="btn btn--ghost" href="/specification" onClick={(e) => { e.preventDefault(); setRoute({ name: "specification" }); }}>Read SPEC §4.11 →</a>
          <a className="btn btn--ghost" href="https://github.com/trustoverip/dtgwg-trust-tasks-tf/tree/main/ceremonies" target="_blank" rel="noreferrer">Source on GitHub →</a>
        </div>
      </PageHero>

      <section style={{ paddingBlock: "var(--tt-space-7)" }}>
        <div className="container">
          <span className="eyebrow" style={{ marginBottom: "var(--tt-space-4)", display: "inline-flex" }}>Published definitions</span>
          <h2 style={{ marginTop: "var(--tt-space-2)" }}>{ceremonies.length} {ceremonies.length === 1 ? "definition" : "definitions"}.</h2>
          <p style={{ color: "var(--tt-text-muted)", maxWidth: "62ch" }}>
            Each entry describes which Trust Tasks compose a flow, which roles perform them, and what completes it. The evidence a completed run produces — the chain and the receipt — is not yet specified; framework 0.4 defines the namespace and the envelope member, not the definition format.
          </p>

          {ceremonies.length === 0 ? (
            <div className="tt-empty" style={{ padding: "var(--tt-space-6)", marginTop: "var(--tt-space-5)" }}>
              No ceremony definitions are currently registered.
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "var(--tt-space-4)", marginTop: "var(--tt-space-6)" }}>
              {ceremonies.map(c => (
                <a
                  key={c.id}
                  className="tt-card"
                  href={`/ceremony/${c.slug}/${c.version}`}
                  onClick={(e) => { e.preventDefault(); setRoute({ name: "ceremony", slug: c.slug, version: c.version }); }}
                  style={{ display: "block", padding: "var(--tt-space-5)", textDecoration: "none" }}
                >
                  <div style={{ display: "flex", alignItems: "baseline", gap: "var(--tt-space-3)", flexWrap: "wrap" }}>
                    <h3 style={{ margin: 0 }}>{c.title}</h3>
                    <code style={{ fontSize: "0.85em", color: "var(--tt-text-muted)" }}>{c.slug}/{c.version}</code>
                    <span className="tt-pill">{c.status}</span>
                  </div>
                  <p style={{ marginBottom: 0, color: "var(--tt-text-muted)" }}>{c.summary}</p>
                </a>
              ))}
            </div>
          )}
        </div>
      </section>
    </React.Fragment>
  );
}

function CeremonyPage({ slug, version, setRoute }) {
  const all = window.TT_CEREMONIES || [];
  // Strict lookup, for the reason BindingSpecPage gives: falling back to the
  // first registered entry renders the wrong document when a route arrives with
  // an unknown slug, and does so silently.
  const ceremony = all.find(c => c.slug === slug && (!version || c.version === version));
  const [def, setDef] = React.useState(null);
  const [err, setErr] = React.useState(null);

  React.useEffect(() => {
    if (!ceremony) return;
    let live = true;
    fetch(ceremony.definitionPath)
      .then(r => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then(j => { if (live) setDef(j); })
      .catch(e => { if (live) setErr(e.message); });
    return () => { live = false; };
  }, [ceremony && ceremony.id]);

  if (!ceremony) {
    return (
      <section className="container">
        <div className="tt-empty" style={{ padding: "var(--tt-space-6)" }}>
          <h1 className="tt-empty__title">No ceremony registered for <code>{slug || "(missing slug)"}{version ? `/${version}` : ""}</code>.</h1>
          <a href="/ceremonies" onClick={(e) => { e.preventDefault(); setRoute({ name: "ceremonies" }); }}>
            See the ceremony registry →
          </a>
        </div>
      </section>
    );
  }

  const steps = def && def.steps ? Object.entries(def.steps) : [];
  const roles = def && def.roles ? Object.entries(def.roles) : [];

  return (
    <React.Fragment>
      <PageHero eyebrow="Ceremony definition" title={ceremony.title} lede={ceremony.summary}>
        <p style={{ marginTop: "var(--tt-space-4)" }}>
          <code>{ceremony.definitionURI}</code>
        </p>
      </PageHero>

      <section style={{ paddingBlock: "var(--tt-space-7)" }}>
        <div className="container">
          {err && (
            <div className="tt-empty" style={{ padding: "var(--tt-space-5)" }}>
              Could not load the definition ({err}).{" "}
              <a href={ceremony.definitionPath}>Fetch it directly →</a>
            </div>
          )}

          {def && (
            <React.Fragment>
              <h2>Roles</h2>
              <ul>
                {roles.map(([name, r]) => (
                  <li key={name}>
                    <code>{name}</code>
                    {r.cardinality === "many" ? " (many)" : ""}
                    {r.evidentiary ? " — evidentiary: party to the meaning, not to any step" : ""}
                    {r.description ? ` — ${r.description}` : ""}
                  </li>
                ))}
              </ul>

              <h2>Steps</h2>
              <div style={{ overflowX: "auto" }}>
                <table className="tt-table">
                  <thead>
                    <tr><th>Step</th><th>Enacts</th><th>From → To</th><th>Follows</th></tr>
                  </thead>
                  <tbody>
                    {steps.map(([name, st]) => (
                      <tr key={name}>
                        <td>
                          <code>{name}</code>
                          {st.optional ? " (optional)" : ""}
                          {st.terminal ? " · terminal" : ""}
                        </td>
                        <td><code style={{ wordBreak: "break-all" }}>{st.kind === "ceremony" ? st.ceremony : st.type}</code></td>
                        <td>{st.issuer} → {st.recipient}</td>
                        <td>{(st.prev || []).join(", ") || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <h2>Evidence</h2>
              <p>
                Level <code>{def.evidence && def.evidence.level}</code>
                {def.evidence && def.evidence.recorders ? <> · recorded by {def.evidence.recorders.map(r => <code key={r}>{r}</code>).reduce((a, b) => [a, ", ", b])}</> : null}
                {def.maxDuration ? <> · within <code>{def.maxDuration}</code></> : null}
              </p>

              <h2>Definition</h2>
              <p style={{ color: "var(--tt-text-muted)" }}>
                Served as <code>application/json</code> at the definition URI above.
              </p>
              <pre style={{ overflowX: "auto" }} tabIndex={0} role="group" aria-label="Ceremony definition (JSON)"><code>{JSON.stringify(def, null, 2)}</code></pre>
            </React.Fragment>
          )}

          <p style={{ marginTop: "var(--tt-space-6)" }}>
            <a href="/ceremonies" onClick={(e) => { e.preventDefault(); setRoute({ name: "ceremonies" }); }} className="btn btn--ghost">← Back to ceremonies</a>
          </p>
        </div>
      </section>
    </React.Fragment>
  );
}


/* ============================================================
   IMPLEMENTATION DETAIL — generic package walkthrough
   ------------------------------------------------------------
   Rust has its own bespoke page (RustImplementationPage) with
   worked code. Go and Dart get this data-driven page: a hero
   plus one card per published (or in-flight) package. Add a
   library here and set `detail: "<id>"` on its libraries.js
   entry to light up the card link on /implementations.
   ============================================================ */
const IMPLEMENTATION_DETAILS = {
  go: {
    accent: "sky",
    eyebrow: "Reference implementation · Go",
    title: "trust-tasks for Go.",
    lede: "A reference Go implementation: the SPEC §7.2 consumer pipeline and a generator for the specifications you pin, with no dependencies beyond the standard library — plus transport, proof and capability modules kept separate so the core stays dependency-free.",
    heading: "A dependency-free core, and modules beside it.",
    blurb: "The core module has zero dependencies — its selling point. Each binding, the proof backend and the capability client live in separate nested modules, each released on its own tag, so a consumer who only wants the types and the pipeline never pulls a transport's cryptography.",
    packages: [
      {
        name: "trust-tasks-go", accent: "sky", role: "Core · types + pipeline",
        tagline: "Generics-typed over the payload, standard library only.",
        summary: "One self-contained package per specification version, plus the hand-written §7.2 pipeline in the trusttasks package. Optional members are pointers throughout — including slices and maps — so a member that is present and empty stays distinguishable from one that is absent, which acl's allowedKeys makes load-bearing.",
        bullets: [
          "Document[P] envelopes, generics-typed over the payload",
          "ConsumeInbound[P, R] — the §7.2 pipeline, guard and freshness wired",
          "cmd/trust-tasks-gen — generate the specifications you pin",
          "Prebuilt specs/<slug>/v<MAJOR>_<MINOR> packages (deprecated)",
          "No dependencies beyond the standard library",
        ],
        repo: "https://github.com/trustoverip/dtgwg-trust-tasks-tf/tree/main/trust-tasks-go",
      },
      {
        name: "trust-tasks-go/didcomm", accent: "violet", role: "DIDComm v2.1 binding · separate module",
        tagline: "Authcrypt envelopes on the standard library.",
        summary: "DIDComm v2.1 authcrypt — ECDH-1PU key agreement over X25519 with A256KW and A256CBC-HS512 — rolled on crypto/ecdh with no third-party code. The sender is authenticated by the ECDH-1PU static secret, not trusted from the header. Interoperates with the affinidi DIDComm stack in both directions.",
        bullets: [
          "PackTrustTask / UnpackTrustTask over authcrypt JWEs",
          "Consumer with the §7.2 pipeline and the replay record",
          "Key-based: a ResolveSender callback, no DID resolution",
          "go get github.com/trustoverip/dtgwg-trust-tasks-tf/trust-tasks-go/didcomm",
        ],
        repo: "https://github.com/trustoverip/dtgwg-trust-tasks-tf/tree/main/trust-tasks-go/didcomm",
      },
      {
        name: "trust-tasks-go/proof", accent: "amber", role: "Data Integrity · separate module",
        tagline: "Verify and sign, on the standard library.",
        summary: "A ProofVerifier behind the framework's seam for eddsa-jcs-2022 (Ed25519) and ecdsa-jcs-2019 (P-256/P-384), with its own RFC 8785 canonicaliser. It reproduces the shared eddsa-jcs-2022 fixture's proofValue byte for byte, so a document signed by the Rust, TypeScript or Dart backend verifies here and the reverse.",
        bullets: [
          "Binds the proof to the in-band issuer",
          "did:key only, no network",
          "go get github.com/trustoverip/dtgwg-trust-tasks-tf/trust-tasks-go/proof",
        ],
        repo: "https://github.com/trustoverip/dtgwg-trust-tasks-tf/tree/main/trust-tasks-go/proof",
      },
      {
        name: "trust-tasks-go/capabilityclient", accent: "teal", role: "Capability wire client · separate module",
        tagline: "Builders and reply parsing for the capability families.",
        summary: "The Go port of the Rust capability client: document builders for governance/capability/* and git-trust/*, envelope parsing and reply classification. Pure wire logic — no crypto, no transport; sign what it builds with trust-tasks-go/proof.",
        bullets: [
          "Idempotent success keyed on the §8.5 extended error code",
          "NewAttempt clears the proof and re-stamps id and issuedAt",
          "go get github.com/trustoverip/dtgwg-trust-tasks-tf/trust-tasks-go/capabilityclient",
        ],
        repo: "https://github.com/trustoverip/dtgwg-trust-tasks-tf/tree/main/trust-tasks-go/capabilityclient",
      },
      {
        name: "trust-tasks-go/tsp", accent: "sky", role: "TSP binding · not yet released",
        tagline: "Seal a document into a ToIP TSP message.",
        summary: "A separate nested Go module built on affinidi-tsp-go. PackTrustTask seals a document into a Direct TSP 1.0 message, signed by the sender's VID and sealed to the recipient; UnpackTrustTask returns the document with the authenticated peer, and Consumer.Receive runs the §7.2 pipeline with the item-11 duplicate-execution record on by default. The sealed {type, document} envelope matches the Rust crate byte-for-byte. It implements binding tsp/0.3 on affinidi-tsp-go v0.2 (TSP 1.0). Built and tested, but not yet tagged for release: it has no release wiring yet.",
        bullets: [
          "PackTrustTask / UnpackTrustTask over a Direct TSP message",
          "Consumer.Receive — guarded §7.2, replay record on by default",
          "AdvertisedSender lets the caller resolve the sender VID",
          "Envelope type: https://trusttasks.org/binding/tsp/0.1/envelope",
        ],
        repo: "https://github.com/trustoverip/dtgwg-trust-tasks-tf/tree/main/trust-tasks-go/tsp",
      },
    ],
  },
  dart: {
    accent: "coral",
    eyebrow: "Reference implementation · Dart",
    title: "trust-tasks for Dart.",
    lede: "A reference Dart implementation: the SPEC §7.2 pipeline and a generator for the specifications you pin, dependency-free — with companion packages for proofs, transports and the capability families, each interoperating with its Rust counterpart.",
    heading: "A dependency-free core, and companions.",
    blurb: "The core is dependency-free — the cryptosuite and the JSON Schema engine are interfaces you supply. Each companion package fills one of those seams or adds a transport, and each is tested against the Rust implementation on the same document.",
    packages: [
      {
        name: "trust_tasks", accent: "coral", role: "Core · types + pipeline",
        tagline: "For Dart and Flutter, dependency-free.",
        summary: "One library per specification plus the §7.2 pipeline, with no dependencies. Outcomes are a sealed hierarchy, so a switch over them is exhaustive; closed value sets are extension types rather than enums, so a value from a newer MINOR is carried through instead of throwing (§5.2).",
        bullets: [
          "TrustTaskDocument<P>, the sealed ConsumeOutcome hierarchy",
          "consumeInbound — the §7.2 pipeline, guard and freshness wired",
          "dart run trust_tasks:generate — the specifications you pin",
          "Prebuilt package:trust_tasks/specs/… libraries (deprecated)",
          "No dependencies — you supply the cryptosuite and schema engine",
        ],
        repo: "https://github.com/trustoverip/dtgwg-trust-tasks-tf/tree/main/trust-tasks-dart",
      },
      {
        name: "trust_tasks_proof", accent: "amber", role: "Data Integrity · proofs",
        tagline: "Verify and sign, on Affinidi's ssi.",
        summary: "A ProofVerifier behind the framework's seam, for eddsa-jcs-2022 and ecdsa-jcs-2019, with issuer binding — and signTrustTask, which produces what it verifies. For the same Ed25519 key, document and created it reproduces the Rust crate's proofValue byte for byte.",
        bullets: [
          "DataIntegrityProofVerifier — did:key offline, or any resolver",
          "signTrustTask — the producing side, refusing what can't verify",
          "Spans ssi 3 and 4, so it sits beside the DIDComm transport",
          "dart pub add trust_tasks_proof",
        ],
        repo: "https://github.com/trustoverip/dtgwg-trust-tasks-tf/tree/main/trust-tasks-dart-proof",
      },
      {
        name: "trust_tasks_https", accent: "teal", role: "HTTPS binding",
        tagline: "A client for the web, a server for anywhere.",
        summary: "A typed HttpsClient that runs on the web and in Flutter, and a framework-agnostic HttpsServer that runs the §7.2 pipeline per request. The server takes a plain request and returns a reply, so any Dart HTTP framework can host it; a dart:io adapter is a separate library so the client keeps web support. Interoperates with the Rust server and client in both directions.",
        bullets: [
          "HttpsClient.send — only a response that belongs to the request",
          "HttpsServer.handle — framework-agnostic; io.dart serves it",
          "Attribution gate, DID-method screen, duplicate guard on by default",
          "dart pub add trust_tasks_https",
        ],
        repo: "https://github.com/trustoverip/dtgwg-trust-tasks-tf/tree/main/trust-tasks-dart-https",
      },
      {
        name: "trust_tasks_didcomm", accent: "violet", role: "DIDComm v2.1 binding",
        tagline: "Authcrypt envelopes on Affinidi's didcomm.",
        summary: "packTrustTask / unpackTrustTask over authcrypt DIDComm v2.1 envelopes, and DidcommConsumer, the guarded inbound path. The sender is the verified skid of the ECDH-1PU layer; the duplicate-execution record a mediated transport needs is on by default and keyed on the document id, never the DIDComm message id. Interoperates with the Rust crate in both directions.",
        bullets: [
          "packTrustTask / unpackTrustTask over authcrypt JWEs",
          "DidcommConsumer — guarded §7.2, replay record on by default",
          "allowedSenders checked before decryption",
          "dart pub add trust_tasks_didcomm",
        ],
        repo: "https://github.com/trustoverip/dtgwg-trust-tasks-tf/tree/main/trust-tasks-dart-didcomm",
      },
      {
        name: "trust_tasks_capability_client", accent: "teal", role: "Capability wire client",
        tagline: "Builders and reply parsing for the capability families.",
        summary: "The Dart port of the Rust capability client: document builders for governance/capability/* and git-trust/*, envelope parsing and reply classification. Outcomes and replies are sealed hierarchies, so a switch over them is exhaustive. Pure wire logic — sign what it builds with trust_tasks_proof.",
        bullets: [
          "Idempotent success keyed on the §8.5 extended error code",
          "Reuses the core's slugFromTypeUri",
          "dart pub add trust_tasks_capability_client",
        ],
        repo: "https://github.com/trustoverip/dtgwg-trust-tasks-tf/tree/main/trust-tasks-dart-capability-client",
      },
      {
        name: "trust_tasks_tsp", accent: "sky", role: "TSP binding · not yet on pub.dev",
        tagline: "Seal a document into a ToIP TSP message.",
        summary: "packTrustTask / unpackTrustTask over Direct TSP 1.0 messages, and TspConsumer, the guarded inbound path. It implements binding tsp/0.3 on affinidi_tsp 0.2 from pub.dev. Built and tested — the sealed {type, document} envelope matches the Rust crate and the Go module byte for byte — but not on pub.dev yet: it has no release wiring yet. That is the half circle on the matrix.",
        bullets: [
          "packTrustTask / unpackTrustTask over a Direct TSP message",
          "TspConsumer — guarded §7.2, replay record on by default",
          "Built on affinidi-tsp-dart; Ed25519 VIDs",
          "Refuses a peer on a TSP draft (unsupportedTspVersion)",
        ],
        repo: "https://github.com/trustoverip/dtgwg-trust-tasks-tf/tree/main/trust-tasks-dart-tsp",
      },
    ],
  },
};

function ImplementationDetailPage({ id, setRoute }) {
  const accent = (c) => `var(--tt-${c})`;
  const detail = IMPLEMENTATION_DETAILS[id];
  if (!detail) return <ImplementationsPage setRoute={setRoute} />;

  return (
    <React.Fragment>
      <PageHero eyebrow={detail.eyebrow} title={detail.title} lede={detail.lede}>
        <div style={{ display: "flex", gap: "var(--tt-space-3)", flexWrap: "wrap", marginTop: "var(--tt-space-4)" }}>
          <a className="btn btn--primary" href="https://github.com/trustoverip/dtgwg-trust-tasks-tf" target="_blank" rel="noreferrer">Source on GitHub →</a>
          <a className="btn btn--ghost" href="/implementations" onClick={(e) => { e.preventDefault(); setRoute({ name: "implementations" }); }}>← All reference libraries</a>
          <a className="btn btn--ghost" href="/specification" onClick={(e) => { e.preventDefault(); setRoute({ name: "specification" }); }}>Read the framework specification →</a>
        </div>
      </PageHero>

      <section style={{ paddingBlock: "var(--tt-space-7)" }}>
        <div className="container">
          <span className="eyebrow" style={{ marginBottom: "var(--tt-space-4)", display: "inline-flex" }}>At a glance</span>
          <h2 style={{ marginTop: "var(--tt-space-2)" }}>{detail.heading}</h2>
          <p style={{ color: "var(--tt-text-muted)", maxWidth: "60ch" }}>{linkifySpec(detail.blurb, setRoute)}</p>

          <div style={{ display: "flex", flexDirection: "column", gap: "var(--tt-space-4)", marginTop: "var(--tt-space-6)" }}>
            {detail.packages.map(pkg => (
              <article
                key={pkg.name}
                style={{
                  border: "1px solid var(--tt-border)",
                  borderLeft: `3px solid ${accent(pkg.accent)}`,
                  padding: "var(--tt-space-5) var(--tt-space-6)",
                  background: "var(--tt-surface-elev)",
                }}
              >
                <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: "var(--tt-space-4)", flexWrap: "wrap", marginBottom: "var(--tt-space-3)" }}>
                  <div>
                    <div style={{ fontFamily: "var(--tt-font-mono)", fontSize: "var(--tt-text-xs)", letterSpacing: "0.06em", textTransform: "uppercase", color: accentText(pkg.accent), marginBottom: "var(--tt-space-1)" }}>
                      {pkg.role}
                    </div>
                    <h3 style={{ margin: 0, fontFamily: "var(--tt-font-mono)" }}>{pkg.name}</h3>
                    <div style={{ fontFamily: "var(--tt-font-serif, var(--tt-font-display))", fontStyle: "italic", color: "var(--tt-text-muted)", marginTop: "var(--tt-space-1)" }}>
                      {pkg.tagline}
                    </div>
                  </div>
                  <a href={pkg.repo} target="_blank" rel="noreferrer" style={{ fontFamily: "var(--tt-font-mono)", fontSize: "var(--tt-text-xs)", letterSpacing: "0.06em", textTransform: "uppercase", color: accentText(pkg.accent), borderBottom: 0, whiteSpace: "nowrap" }}>
                    Source →
                  </a>
                </div>
                <p style={{ color: "var(--tt-text-muted)", marginTop: 0 }}>{linkifySpec(pkg.summary, setRoute)}</p>
                <ul style={{ margin: "var(--tt-space-3) 0 0", paddingLeft: "1.1em", color: "var(--tt-text-muted)", lineHeight: 1.7 }}>
                  {pkg.bullets.map(b => <li key={b}>{linkifySpec(b, setRoute)}</li>)}
                </ul>
              </article>
            ))}
          </div>

          <p style={{ color: "var(--tt-text-muted)", marginTop: "var(--tt-space-6)", fontSize: "var(--tt-text-sm)" }}>
            <a href="/implementations" onClick={(e) => { e.preventDefault(); setRoute({ name: "implementations" }); }}>← Back to the capability matrix</a>
          </p>
        </div>
      </section>
    </React.Fragment>
  );
}

Object.assign(window, {
  HomePage, RegistryPage, RegistryCard, SpecPage, CategoriesPage, AboutPage, ContributingPage, GlossaryPage, FrameworkSpecPage, ImplementationsPage, RustImplementationPage, ImplementationDetailPage, BindingsPage, BindingSpecPage, CeremoniesPage, CeremonyPage
});
