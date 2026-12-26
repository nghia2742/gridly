/**
 * JSON for the values a cell can hold. Objects with a `$` key are ours: they
 * stand for what JSON cannot write.
 */
type Tagged = { $: "undefined" | "date" | "number" | "bigint" | "object"; v?: unknown };

/** Deeper values are taken for circular ones. */
const MAX_DEPTH = 50;

/**
 * The value as JSON data, or undefined when it cannot be written and read back
 * as the same value: functions, symbols, class instances, circular objects.
 */
export function encodeValue(value: unknown, depth = 0): unknown {
  if (value === null || typeof value === "string" || typeof value === "boolean") return value;
  if (value === undefined) return { $: "undefined" } satisfies Tagged;
  if (typeof value === "number") {
    if (Number.isFinite(value) && !Object.is(value, -0)) return value;
    return { $: "number", v: Object.is(value, -0) ? "-0" : String(value) } satisfies Tagged;
  }
  if (typeof value === "bigint") return { $: "bigint", v: String(value) } satisfies Tagged;
  if (typeof value !== "object" || depth > MAX_DEPTH) return undefined;
  const prototype: unknown = Object.getPrototypeOf(value);
  if (value instanceof Date) {
    if (prototype !== Date.prototype) return undefined;
    const time = value.getTime();
    return { $: "date", v: Number.isNaN(time) ? null : time } satisfies Tagged;
  }
  if (Array.isArray(value)) {
    const items: unknown[] = [];
    for (const item of value) {
      const encoded = encodeValue(item, depth + 1);
      if (encoded === undefined) return undefined;
      items.push(encoded);
    }
    return items;
  }
  if (prototype !== Object.prototype && prototype !== null) return undefined;
  const entries: [string, unknown][] = [];
  for (const [key, item] of Object.entries(value)) {
    const encoded = encodeValue(item, depth + 1);
    if (encoded === undefined) return undefined;
    entries.push([key, encoded]);
  }
  // Entries rather than a literal object: a key can be `$` or `__proto__`.
  if ("$" in value) return { $: "object", v: entries } satisfies Tagged;
  return Object.fromEntries(entries);
}

/** The value `encodeValue` wrote. Throws for data it did not write. */
export function decodeValue(encoded: unknown): unknown {
  if (Array.isArray(encoded)) return encoded.map(decodeValue);
  if (typeof encoded !== "object" || encoded === null) return encoded;
  if (!("$" in encoded)) return decodeEntries(Object.entries(encoded));
  const { $: tag, v } = encoded as Tagged;
  if (tag === "undefined") return undefined;
  if (tag === "date") return new Date(v === null ? NaN : (v as number));
  if (tag === "number") return Number(v);
  if (tag === "bigint") return BigInt(v as string);
  if (tag === "object") return decodeEntries(v as [string, unknown][]);
  throw new Error("Unknown value in a stored draft");
}

function decodeEntries(entries: [string, unknown][]) {
  return Object.fromEntries(entries.map(([key, item]) => [key, decodeValue(item)]));
}
