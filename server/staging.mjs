import next from "../.open-next/worker.js";
import brochure from "../.open-next/brochure.json";

// Use a single same-origin URL for downloads and browser PDF viewers.
function byteRange(value, size) {
  if (!value) return [0, size - 1];
  const match = /^bytes=(\d*)-(\d*)$/.exec(value);
  if (!match || (!match[1] && !match[2])) return null;
  const start = match[1]
    ? Number(match[1])
    : Math.max(0, size - Number(match[2]));
  const end =
    match[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
  return start <= end ? [start, end] : null;
}

async function streamParts(url, assets, writable, start, end) {
  const { partSize, size } = brochure;
  try {
    for (let pos = start; pos <= end;) {
      const part = Math.floor(pos / partSize);
      const first = pos % partSize;
      const last = Math.min(partSize - 1, end - part * partSize);
      const whole =
        first === 0 && last === Math.min(partSize, size - part * partSize) - 1;
      const src = new URL("/brochure-parts/" + part + ".bin", url);
      const response = await assets.fetch(
        src,
        whole
          ? {}
          : {
              headers: { Range: "bytes=" + first + "-" + last },
            },
      );
      if (![200, 206].includes(response.status) || !response.body)
        throw Error("Brochure part unavailable");
      if (whole || response.status === 206) {
        await response.body.pipeTo(writable, { preventClose: true });
      } else {
        // An uncached asset can be returned in full even for a range request.
        const writer = writable.getWriter();
        try {
          let offset = 0;
          for await (const chunk of response.body) {
            const nextOffset = offset + chunk.byteLength;
            if (nextOffset > first)
              await writer.write(
                chunk.subarray(Math.max(0, first - offset), last + 1 - offset),
              );
            if (nextOffset > last) break;
            offset = nextOffset;
          }
        } finally {
          writer.releaseLock();
        }
      }
      pos += last - first + 1;
    }
    await writable.close();
  } catch (error) {
    await writable.abort(error);
  }
}

function pdf(request, env, ctx) {
  const { size, hash } = brochure;
  const range = request.headers.get("range");
  const bounds = byteRange(range, size);
  if (!bounds)
    return new Response(null, {
      status: 416,
      headers: { "Content-Range": "bytes */" + size },
    });
  const [start, end] = bounds;
  const length = end - start + 1;
  const headers = new Headers({
    "Content-Type": "application/pdf",
    "Content-Length": String(length),
    "Accept-Ranges": "bytes",
    "Cache-Control": "public, max-age=3600",
    "X-Robots-Tag": "noindex, nofollow",
    ETag: '"' + hash + '"',
  });
  if (range)
    headers.set("Content-Range", "bytes " + start + "-" + end + "/" + size);
  const init = { headers, status: range ? 206 : 200 };
  if (request.method === "HEAD") return new Response(null, init);
  const { readable, writable } = new FixedLengthStream(length);
  ctx.waitUntil(streamParts(request.url, env.ASSETS, writable, start, end));
  return new Response(readable, init);
}

export default {
  async fetch(request, env, ctx) {
    if (request.method !== "GET" && request.method !== "HEAD")
      return new Response(null, {
        status: 405,
        headers: { Allow: "GET, HEAD" },
      });
    if (new URL(request.url).pathname === "/documents/brochure.pdf")
      return pdf(request, env, ctx);
    const response = await next.fetch(request, env, ctx);
    const result = new Response(response.body, response);
    result.headers.set("X-Robots-Tag", "noindex, nofollow");
    return result;
  },
};
