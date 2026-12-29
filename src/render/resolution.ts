const high = [3686400, 2359296, 1587600, 1040400, 810000]
const performance = [1280000, 960000, 720000, 520000, 368640]

/** Give a fast GPU room for native 1440p. Use multi-second windows and
 * different thresholds for stepping down and back up, so one expensive
 * shader compile or camera switch can't make the street breathe. */
export class RenderScale {
  private level = 0
  private seconds = 0
  private samples = 0
  private spare = 0

  budget(fast: boolean) {
    return (fast ? performance : high)[this.level]
  }

  reset() {
    this.level = this.seconds = this.samples = this.spare = 0
  }
  observe(dt: number) {
    if (dt <= 0) return false
    this.seconds += dt
    this.samples++
    if (this.seconds < 1.6) return false
    const average = this.seconds / this.samples
    this.seconds = this.samples = 0
    this.spare = average < 0.018 ? this.spare + 1 : 0
    if (average > 0.027 && this.level < high.length - 1) {
      this.level++
      return true
    }
    if (this.spare >= 4 && this.level > 0) {
      this.spare = 0
      this.level--
      return true
    }
    return false
  }
}

export function dimensions(width: number, height: number, dpr: number, budget: number) {
  const scale = Math.min(dpr, 2, Math.sqrt(budget / Math.max(1, width * height)))
  return [Math.max(1, Math.round(width * scale)), Math.max(1, Math.round(height * scale))] as const
}
