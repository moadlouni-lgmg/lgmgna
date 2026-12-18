import { workflows } from "../components/workflows";
import { localInbox } from "./runtime";
import { validate, type Values } from "../components/validation";

const limit = 16 * 1024;
function response(status: number, body: object = {}) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

async function parse(request: Request) {
  const stream = request.body?.getReader();
  if (!stream) return null;
  let length = 0,
    text = "";
  const decoder = new TextDecoder();
  for (;;) {
    const { done, value } = await stream.read();
    if (done) break;
    length += value.length;
    if (length > limit) {
      await stream.cancel();
      return null;
    }
    text += decoder.decode(value, { stream: true });
  }
  return JSON.parse(text + decoder.decode());
}

export async function receive(request: Request) {
  const host = request.headers.get("host");
  const db = localInbox(host);
  if (!db) return response(404);
  if (
    request.headers.get("origin") !== "http://" + host ||
    request.headers.get("sec-fetch-site") === "cross-site"
  )
    return response(403);
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json")
    return response(415);
  if (Number(request.headers.get("content-length")) > limit)
    return response(413);
  const input = await parse(request).catch(() => null);
  if (
    !input ||
    typeof input.id !== "string" ||
    !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(
      input.id,
    ) ||
    typeof input.workflow !== "string" ||
    !Object.hasOwn(workflows, input.workflow) ||
    !input.values ||
    typeof input.values !== "object" ||
    Array.isArray(input.values)
  )
    return response(400);
  const { id, workflow, values } = input;
  const fields = workflows[workflow].fields;
  const clean: Values = {};
  for (const [key, value] of Object.entries(values)) {
    if (typeof value !== "string" || !fields.some((f) => f.id === key))
      return response(400);
    clean[key] = value.trim();
  }
  const errors = validate(fields, clean);
  if (Object.keys(errors).length) return response(422, { errors });
  const payload = JSON.stringify(
    clean,
    fields.map((f) => f.id),
  );
  try {
    // A lost response can be retried with the same ID without duplicating an inquiry.
    const row = await db
      .prepare(
        "INSERT INTO requests (id,workflow,payload) VALUES (?1,?2,?3) ON CONFLICT(id) DO NOTHING RETURNING id",
      )
      .bind(id, workflow, payload)
      .first();
    if (!row) {
      const same = await db
        .prepare(
          "SELECT id FROM requests WHERE id=?1 AND workflow=?2 AND payload=?3",
        )
        .bind(id, workflow, payload)
        .first();
      if (!same) return response(409);
    }
    return response(row ? 201 : 200, { id });
  } catch {
    return response(503);
  }
}
