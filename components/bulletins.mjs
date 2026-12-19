// Only fictional rows belong in a public build. Keep real indexes server-side.
function normalize(value) {
  const trimmed = value.trim();
  if (!trimmed) return "";
  if (trimmed.length > 48 || !/^[a-zA-Z0-9]+(?:-[a-zA-Z0-9]+)*$/.test(trimmed))
    return null;
  return trimmed.toUpperCase();
}

/**
 * Index the source pairs once. Keep references even if their PDFs are missing.
 * @param {Iterable<{serial:string, reference:string}>} rows
 */
export function createBulletinLookup(rows) {
  /** @type {Map<string, Set<string>>} */
  const bySerial = new Map();
  for (const { serial, reference } of rows) {
    const key = normalize(serial);
    if (!key || !reference.trim()) throw Error("Invalid bulletin assignment");
    if (!bySerial.has(key)) bySerial.set(key, new Set());
    bySerial.get(key).add(reference.trim());
  }
  /** @param {string} input */
  return function lookup(input) {
    const serial = normalize(input);
    if (serial === null) return { status: "invalid", references: [] };
    if (!serial) return { status: "empty", references: [] };
    const matches = bySerial.get(serial);
    return {
      serial,
      status: matches ? "matched" : "unknown",
      references: matches ? Array.from(matches) : [],
    };
  };
}
