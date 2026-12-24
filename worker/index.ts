type AssetFetcher = {
  fetch(request: Request): Promise<Response>
}

type WorkerEnv = {
  ASSETS: AssetFetcher
}

const GITHUB_TOKEN_ENDPOINT = "https://github.com/login/oauth/access_token"

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url)
    if (url.pathname === "/_oauth/github/access_token") {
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
    return env.ASSETS.fetch(request)
  },
}
