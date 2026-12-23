const cacheStore = new Map();

/**
 * Retrieve cached value if present and not expired.
 */
export function getCached(key) {
  const entry = cacheStore.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cacheStore.delete(key);
    return null;
  }
  return entry.value;
}

/**
 * Store a value in memory cache with a TTL in milliseconds.
 */
export function setCached(key, value, ttlMs = 5 * 60 * 1000) {
  if (cacheStore.size > 250) {
    const oldestKey = cacheStore.keys().next().value;
    if (oldestKey) cacheStore.delete(oldestKey);
  }
  cacheStore.set(key, {
    value,
    expiresAt: Date.now() + ttlMs,
  });
}

/**
 * Fetch JSON with timeout, external AbortSignal support, and structured errors.
 */
export async function fetchJson(url, options = {}) {
  const { timeoutMs = 12000, signal, ...fetchOpts } = options;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(new Error('Request timed out')), timeoutMs);

  const forwardAbort = () => controller.abort(signal?.reason || new Error('Request aborted'));
  if (signal) {
    if (signal.aborted) {
      clearTimeout(timeoutId);
      throw new DOMException('Aborted', 'AbortError');
    }
    signal.addEventListener('abort', forwardAbort, { once: true });
  }

  try {
    const response = await fetch(url, {
      ...fetchOpts,
      signal: controller.signal,
    });

    if (!response.ok) {
      const err = new Error(`HTTP ${response.status} ${response.statusText}`);
      err.status = response.status;
      throw err;
    }

    return await response.json();
  } finally {
    clearTimeout(timeoutId);
    if (signal) {
      signal.removeEventListener('abort', forwardAbort);
    }
  }
}

/**
 * Sequential rate-limited queue to respect public API usage policies (e.g. Nominatim 1 req/sec).
 */
export function createRateLimiter(minIntervalMs = 1050) {
  let queue = Promise.resolve();
  let lastRunAt = 0;

  return function enqueue(taskFn) {
    const run = queue.then(async () => {
      const now = Date.now();
      const waitMs = Math.max(0, lastRunAt + minIntervalMs - now);
      if (waitMs > 0) {
        await new Promise((resolve) => setTimeout(resolve, waitMs));
      }
      lastRunAt = Date.now();
      return taskFn();
    });

    queue = run.catch(() => {});
    return run;
  };
}
