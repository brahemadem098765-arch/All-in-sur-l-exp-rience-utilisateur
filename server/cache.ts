interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

export class LruTtlCache<T = unknown> {
  private map = new Map<string, CacheEntry<T>>();

  constructor(
    private readonly maxSize = 250,
    private readonly defaultTtlMs = 1000 * 60 * 60 * 6
  ) {}

  get(key: string): T | undefined {
    const entry = this.map.get(key);
    if (!entry) return undefined;
    if (Date.now() > entry.expiresAt) {
      this.map.delete(key);
      return undefined;
    }
    this.map.delete(key);
    this.map.set(key, entry);
    return entry.value;
  }

  set(key: string, value: T, ttlMs = this.defaultTtlMs): void {
    if (this.map.has(key)) {
      this.map.delete(key);
    } else if (this.map.size >= this.maxSize) {
      const oldest = this.map.keys().next().value;
      if (oldest !== undefined) {
        this.map.delete(oldest);
      }
    }
    this.map.set(key, { value, expiresAt: Date.now() + ttlMs });
  }
}

export const llmServerCache = new LruTtlCache<unknown>(300);
