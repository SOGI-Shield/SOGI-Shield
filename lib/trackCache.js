// Shared short-lived in-memory cache for /api/track-report and /api/update-status
const trackCache = new Map();
const TRACK_CACHE_TTL = 30000; // 30 seconds

export function getCachedTrackReport(code) {
  if (!code) return null;
  const cached = trackCache.get(code);
  if (cached && Date.now() - cached.timestamp < TRACK_CACHE_TTL) {
    return cached.report;
  }
  return null;
}

export function setCachedTrackReport(code, report) {
  if (!code) return;
  trackCache.set(code, { report, timestamp: Date.now() });
}

export function invalidateTrackCache(code) {
  if (code) trackCache.delete(code);
}
