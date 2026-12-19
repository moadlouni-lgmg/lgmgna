import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createBulletinLookup } from "../components/bulletins.mjs";

test("Exact lookup preserves leading zeros, hyphens and every distinct reference", () => {
  const lookup = createBulletinLookup([
    { serial: " demo-0042 ", reference: "FIRST" },
    { serial: "DEMO-0042", reference: "FIRST" },
    { serial: "DEMO-0042", reference: "SECOND" },
    { serial: "DEMO-42", reference: "SECOND" },
  ]);
  const result = lookup("  Demo-0042  ");
  assert.deepEqual(result, {
    status: "matched",
    serial: "DEMO-0042",
    references: ["FIRST", "SECOND"],
  });
  result.references.pop();
  assert.equal(lookup("DEMO-0042").references.length, 2);
  assert.deepEqual(lookup("DEMO-42").references, ["SECOND"]);
  for (const key of ["DEMO-004", "DEMO-00420", "DEMO0042", "DEM0-0042"]) {
    assert.equal(lookup(key).status, "unknown");
    assert.deepEqual(lookup(key).references, []);
  }
});
test("Empty, malformed and unknown serials are separate outcomes", () => {
  const lookup = createBulletinLookup([]);
  assert.equal(lookup("  ").status, "empty");
  for (const key of ["-42", "D--42", "D-", "D 42", "ß", "A".repeat(49), "D*"])
    assert.equal(lookup(key).status, "invalid");
  assert.equal(lookup("DEMO-001").status, "unknown");
  for (const bad of [
    { serial: " ", reference: "X" },
    { serial: "DEMO-001", reference: "" },
  ])
    assert.throws(() => createBulletinLookup([bad]), /Invalid bulletin/);
});
test("Public examples contain only demo machines and local sample PDFs", () => {
  const { machines, documents } = JSON.parse(
    readFileSync("content/sample-bulletins.json", "utf8"),
  );
  const refs = new Set(machines.flatMap((m) => m.references));
  assert.deepEqual(refs, new Set(documents.map((d) => d.reference)));
  assert.equal(documents.length, refs.size);
  assert.equal(machines.length, new Set(machines.map((m) => m.serial)).size);
  for (const { serial } of machines) assert.match(serial, /^DEMO-\d{3}$/);
  for (const { reference, pdf } of documents) {
    assert.match(reference, /^SAMPLE-[A-Z]$/);
    assert.equal(pdf, "/documents/" + reference + ".pdf");
  }
});
