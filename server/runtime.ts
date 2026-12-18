import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { D1Database, R2Bucket } from "@cloudflare/workers-types";

declare global {
  interface CloudflareEnv {
    INBOX: D1Database;
    DOCUMENTS: R2Bucket;
    INTAKE_MODE: string;
  }
}

// No inbox route exists on Pages. Never expose the local review inbox on a public host.
export function localInbox(host: string | null) {
  const { env } = getCloudflareContext();
  if (
    env.INTAKE_MODE !== "local-only" ||
    !/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(host ?? "")
  )
    return null;
  return env.INBOX;
}

export async function brochure(request: Request) {
  const { env } = getCloudflareContext();
  const key = "brochure.pdf";
  const head = await env.DOCUMENTS.head(key);
  if (!head) return new Response("Brochure unavailable.", { status: 404 });
  const spec = request.headers.get("range");
  const headers = new Headers({
    "content-type": "application/pdf",
    "accept-ranges": "bytes",
    etag: head.httpEtag,
    "content-length": String(head.size),
    "cache-control": "public, max-age=3600",
  });
  if (request.method === "HEAD") return new Response(null, { headers });
  let range;
  if (spec) {
    const match = /^bytes=(\d+)-(\d*)$/.exec(spec);
    const offset = Number(match?.[1]);
    const end = match?.[2]
      ? Math.min(Number(match[2]), head.size - 1)
      : head.size - 1;
    if (!match || offset > end)
      return new Response(null, {
        status: 416,
        headers: { "content-range": "bytes */" + head.size },
      });
    range = { offset, length: end - offset + 1 };
    headers.set(
      "content-range",
      "bytes " + offset + "-" + end + "/" + head.size,
    );
    headers.set("content-length", String(range.length));
  }
  const doc = await env.DOCUMENTS.get(key, { range });
  if (!doc) return new Response("Brochure unavailable.", { status: 404 });
  return new Response(doc.body as unknown as ReadableStream, {
    headers,
    status: range ? 206 : 200,
  });
}
