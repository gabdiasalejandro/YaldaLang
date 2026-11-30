/**
 * Fixed-window counter kept in memory. One API container serves the app, so no shared store is
 * needed; a restart resets the counters.
 */
export class RateLimiter {
  private readonly windows = new Map<string, { start: number; count: number }>()
  private nextSweep = 0
  private readonly limit: number
  private readonly windowMs: number
  private readonly maxKeys: number

  /** `maxKeys` bounds memory: past it, the oldest windows are dropped first. */
  constructor(limit: number, windowMs: number, maxKeys = 50_000) {
    this.limit = limit
    this.windowMs = windowMs
    this.maxKeys = maxKeys
  }

  get size(): number {
    return this.windows.size
  }

  /** Counts one attempt for every key; false when any of them is over the limit. */
  hit(keys: readonly string[], now: number): boolean {
    this.sweep(now)
    let allowed = true
    for (const key of keys) {
      let window = this.windows.get(key)
      if (!window || now - window.start >= this.windowMs) {
        window = { start: now, count: 0 }
        this.windows.delete(key)
        this.windows.set(key, window)
        // Maps keep insertion order, so the first keys are the oldest windows.
        while (this.windows.size > this.maxKeys) this.windows.delete(this.windows.keys().next().value!)
      }
      window.count++
      if (window.count > this.limit) allowed = false
    }
    return allowed
  }

  private sweep(now: number): void {
    if (now < this.nextSweep) return
    this.nextSweep = now + this.windowMs
    for (const [key, window] of this.windows) {
      if (now - window.start >= this.windowMs) this.windows.delete(key)
    }
  }
}
