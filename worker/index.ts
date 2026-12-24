type AssetFetcher = {
  fetch(request: Request): Promise<Response>
}

type WorkerEnv = {
  ASSETS: AssetFetcher
}

type CloudflareRequestInit = RequestInit & {
  cf?: {
    cacheEverything?: boolean
    cacheTtl?: number
  }
}

const GITHUB_TOKEN_ENDPOINT = "https://github.com/login/oauth/access_token"
const ALLOWED_REPOS = new Set(["miao", "mtty"])
const SAFE_ASSET_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/
const SAFE_TAG_RE = /^v[0-9]+\.[0-9]+\.[0-9]+(?:[-+][A-Za-z0-9.-]+)?$/
const INLINE_EXT_RE = /\.(json|txt|sha256|sig|pub|md)$/i

function securityHeaders(extra: Record<string, string> = {}): Headers {
  const headers = new Headers({
    "x-content-type-options": "nosniff",
    "x-frame-options": "DENY",
    "referrer-policy": "strict-origin-when-cross-origin",
    ...extra,
  })
  return headers
}

async function handleGithubOAuth(request: Request): Promise<Response> {
  if (request.method !== "POST") {
    return new Response("Method Not Allowed", { status: 405 })
  }
  const headers = new Headers()
  const accept = request.headers.get("accept")
  if (accept) headers.set("accept", accept)
  const contentType = request.headers.get("content-type")
  if (contentType) headers.set("content-type", contentType)
  const authorization = request.headers.get("authorization")
  if (authorization) headers.set("authorization", authorization)
  headers.set("user-agent", "mhub-oauth-relay/1.0")

  const upstream = await fetch(GITHUB_TOKEN_ENDPOINT, {
    method: "POST",
    headers,
    body: await request.arrayBuffer(),
    redirect: "manual",
  })
  const responseHeaders = new Headers()
  const upstreamType = upstream.headers.get("content-type")
  if (upstreamType) responseHeaders.set("content-type", upstreamType)
  responseHeaders.set("cache-control", "no-store")
  return new Response(await upstream.arrayBuffer(), {
    status: upstream.status,
    headers: responseHeaders,
  })
}

interface GithubReleaseAsset {
  name?: string
  size?: number
}

interface GithubReleasePayload {
  tag_name?: string
  published_at?: string
  assets?: GithubReleaseAsset[]
}

async function fetchLatestReleaseSummary(repo: string) {
  const res = await fetch(`https://api.github.com/repos/mttydev/${repo}/releases/latest`, {
    headers: {
      accept: "application/vnd.github+json",
      "user-agent": "mtty-dev-downloads/1.0",
    },
    cf: { cacheEverything: true, cacheTtl: 300 },
  } as CloudflareRequestInit)
  if (!res.ok) return null
  const data = (await res.json()) as GithubReleasePayload
  const assets = Array.isArray(data.assets)
    ? data.assets
        .filter((a): a is { name: string; size: number } => typeof a.name === "string" && SAFE_ASSET_RE.test(a.name))
        .map((a) => ({ name: a.name, size: typeof a.size === "number" ? a.size : 0 }))
    : []
  return {
    tag: typeof data.tag_name === "string" && SAFE_TAG_RE.test(data.tag_name) ? data.tag_name : "",
    publishedAt: typeof data.published_at === "string" ? data.published_at : "",
    assets,
  }
}

async function handleReleasesApi(request: Request): Promise<Response> {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response("Method Not Allowed", { status: 405 })
  }
  const [miao, mtty] = await Promise.all([
    fetchLatestReleaseSummary("miao").catch(() => null),
    fetchLatestReleaseSummary("mtty").catch(() => null),
  ])
  const headers = securityHeaders({
    "content-type": "application/json; charset=utf-8",
    "cache-control": "public, max-age=300, s-maxage=300",
    "access-control-allow-origin": "*",
  })
  return new Response(request.method === "HEAD" ? null : JSON.stringify({ miao, mtty }), {
    status: 200,
    headers,
  })
}

async function streamGithubAsset(
  request: Request,
  repo: string,
  tag: string | null,
  filename: string,
): Promise<Response> {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response("Method Not Allowed", { status: 405 })
  }
  if (!ALLOWED_REPOS.has(repo) || !SAFE_ASSET_RE.test(filename) || filename.includes("..")) {
    return new Response("Not Found", { status: 404 })
  }
  if (tag !== null && !SAFE_TAG_RE.test(tag)) {
    return new Response("Not Found", { status: 404 })
  }
  const upstreamUrl =
    tag === null
      ? `https://github.com/mttydev/${repo}/releases/latest/download/${encodeURIComponent(filename)}`
      : `https://github.com/mttydev/${repo}/releases/download/${encodeURIComponent(tag)}/${encodeURIComponent(filename)}`

  const reqHeaders = new Headers({
    "user-agent": "mtty-dev-downloads/1.0",
  })
  const range = request.headers.get("range")
  if (range) reqHeaders.set("range", range)
  const ifNoneMatch = request.headers.get("if-none-match")
  if (ifNoneMatch) reqHeaders.set("if-none-match", ifNoneMatch)

  const upstream = await fetch(upstreamUrl, {
    method: request.method,
    headers: reqHeaders,
    redirect: "follow",
    cf: {
      cacheEverything: true,
      cacheTtl: tag === null ? 300 : 86400,
    },
  } as CloudflareRequestInit)

  if (!upstream.ok && upstream.status !== 206 && upstream.status !== 304) {
    return new Response(upstream.status === 404 ? "Not Found" : "Upstream Error", {
      status: upstream.status === 404 ? 404 : 502,
      headers: securityHeaders({ "cache-control": "no-store" }),
    })
  }

  const isInline = INLINE_EXT_RE.test(filename) || filename === "LICENSE"
  const headers = securityHeaders({
    "cache-control": tag === null ? "public, max-age=300, s-maxage=300" : "public, max-age=86400, immutable",
    "content-disposition": isInline ? `inline; filename="${filename}"` : `attachment; filename="${filename}"`,
    "access-control-allow-origin": "*",
  })
  for (const key of ["content-type", "content-length", "content-range", "accept-ranges", "etag", "last-modified"]) {
    const val = upstream.headers.get(key)
    if (val) headers.set(key, val)
  }
  if (!headers.has("content-type")) {
    headers.set("content-type", isInline ? "text/plain; charset=utf-8" : "application/octet-stream")
  }

  return new Response(request.method === "HEAD" ? null : upstream.body, {
    status: upstream.status,
    headers,
  })
}

async function handleInstallScript(request: Request, isPs1: boolean): Promise<Response> {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response("Method Not Allowed", { status: 405 })
  }
  const file = isPs1 ? "install.ps1" : "install"
  const upstream = await fetch(`https://raw.githubusercontent.com/mttydev/miao/main/${file}`, {
    headers: { "user-agent": "mtty-dev-downloads/1.0" },
    cf: { cacheEverything: true, cacheTtl: 300 },
  } as CloudflareRequestInit)
  if (!upstream.ok) {
    return new Response("Not Found", { status: 404 })
  }
  const raw = await upstream.text()
  const rewritten = raw
    .replaceAll("https://github.com/mttydev/miao/releases/latest/download/", "https://mtty.dev/downloads/miao/latest/")
    .replaceAll("https://github.com/mttydev/miao/releases/download/", "https://mtty.dev/downloads/miao/")
  return new Response(request.method === "HEAD" ? null : rewritten, {
    status: 200,
    headers: securityHeaders({
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "public, max-age=300",
    }),
  })
}

async function handleDownloads(request: Request, url: URL, env: WorkerEnv): Promise<Response> {
  const path = url.pathname
  // Branded Astro download landing page
  if (path === "/downloads" || path === "/downloads/") {
    return env.ASSETS.fetch(request)
  }
  if (path === "/downloads/api/releases") {
    return handleReleasesApi(request)
  }

  // Redirect bare repo folder URLs (/downloads/miao/latest/ or /downloads/mtty/latest/)
  // to the branded download page instead of exposing an unstyled file listing.
  const folderMatch = path.match(/^\/downloads\/(miao|mtty)(?:\/latest)?\/?$/)
  if (folderMatch) {
    const repo = folderMatch[1]
    const acceptLang = (request.headers.get("accept-language") ?? "").toLowerCase()
    const target = acceptLang.includes("zh") ? `/zh/downloads/#${repo}` : `/downloads/#${repo}`
    return Response.redirect(new URL(target, url.origin).toString(), 302)
  }

  // GitHub-compatible redirect for `/downloads/<repo>/releases/latest`
  const latestMeta = path.match(/^\/downloads\/(miao|mtty)\/releases\/latest\/?$/)
  if (latestMeta) {
    const repo = latestMeta[1]
    const summary = await fetchLatestReleaseSummary(repo).catch(() => null)
    if (!summary?.tag) {
      return Response.redirect(new URL(`/downloads/#${repo}`, url.origin).toString(), 302)
    }
    return Response.redirect(
      new URL(`/downloads/${repo}/releases/tag/${encodeURIComponent(summary.tag)}`, url.origin).toString(),
      302,
    )
  }

  // GitHub-compatible asset paths:
  // /downloads/<repo>/releases/latest/download/<file>
  // /downloads/<repo>/releases/download/<tag>/<file>
  const ghLatest = path.match(/^\/downloads\/(miao|mtty)\/releases\/latest\/download\/([^/]+)$/)
  if (ghLatest) {
    return streamGithubAsset(request, ghLatest[1], null, decodeURIComponent(ghLatest[2]))
  }
  const ghTagged = path.match(/^\/downloads\/(miao|mtty)\/releases\/download\/([^/]+)\/([^/]+)$/)
  if (ghTagged) {
    return streamGithubAsset(request, ghTagged[1], decodeURIComponent(ghTagged[2]), decodeURIComponent(ghTagged[3]))
  }

  // Clean short asset paths:
  // /downloads/<repo>/latest/<file>
  // /downloads/<repo>/<tag>/<file>
  const shortLatest = path.match(/^\/downloads\/(miao|mtty)\/latest\/([^/]+)$/)
  if (shortLatest) {
    return streamGithubAsset(request, shortLatest[1], null, decodeURIComponent(shortLatest[2]))
  }
  const shortTagged = path.match(/^\/downloads\/(miao|mtty)\/([^/]+)\/([^/]+)$/)
  if (shortTagged) {
    return streamGithubAsset(request, shortTagged[1], decodeURIComponent(shortTagged[2]), decodeURIComponent(shortTagged[3]))
  }

  return env.ASSETS.fetch(request)
}

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url)
    if (url.pathname === "/_oauth/github/access_token") {
      return handleGithubOAuth(request)
    }
    if (url.pathname === "/miao/install") {
      return handleInstallScript(request, false)
    }
    if (url.pathname === "/miao/install.ps1") {
      return handleInstallScript(request, true)
    }
    if (url.pathname === "/downloads" || url.pathname.startsWith("/downloads/")) {
      return handleDownloads(request, url, env)
    }
    return env.ASSETS.fetch(request)
  },
}
