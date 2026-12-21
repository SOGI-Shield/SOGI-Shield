/**
 * Privacy-preserving search utilities for SOGI-Shield.
 * - Computes a local double SHA-256 hash (`SHA-256(SHA-256(query) + ":" + code)`)
 *   so search cache tags and request references never store raw queries.
 * - Builds safe DuckDuckGo external search URLs without Google tracking.
 */

export async function sha256Hex(input) {
  const text = String(input ?? "");
  if (typeof crypto !== "undefined" && crypto.subtle) {
    const encoded = new TextEncoder().encode(text);
    const buffer = await crypto.subtle.digest("SHA-256", encoded);
    return Array.from(new Uint8Array(buffer))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  return "";
}

/**
 * Generates a random short salt/code if one isn't supplied.
 */
export function generateSearchCode() {
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    const bytes = new Uint8Array(8);
    crypto.getRandomValues(bytes);
    return Array.from(bytes)
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  return Math.random().toString(36).slice(2, 10);
}

/**
 * Computes double SHA-256 + code digest locally:
 *   step1 = SHA-256(normalizedQuery)
 *   final = SHA-256(step1 + ":" + code)
 */
export async function buildSearchIntegrityHash(query, code) {
  const normalized = String(query ?? "").trim().toLowerCase();
  const nonce = code || generateSearchCode();
  const firstHash = await sha256Hex(normalized);
  const secondHash = await sha256Hex(`${firstHash}:${nonce}`);
  return { hash: secondHash, code: nonce };
}

/**
 * Builds a privacy-respecting DuckDuckGo search URL.
 */
export function buildDuckDuckGoSearchUrl(query) {
  const q = String(query ?? "").trim();
  if (!q) return "https://duckduckgo.com/";
  return `https://duckduckgo.com/?q=${encodeURIComponent(q)}&ia=web`;
}
