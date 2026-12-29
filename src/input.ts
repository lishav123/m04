import type { Controls } from './auto'

export class Input {
  keys = new Set<string>()
  private touches = new Map<number, string>()
  onAction: (code: string) => void = () => {}
  clear() {
    this.keys.clear()
    this.touches.clear()
    document.querySelectorAll('.held').forEach((el) => el.classList.remove('held'))
  }
  constructor() {
    window.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      // Keep the native Space action when navigating the pause dialog.
      if (e.code === 'Space' && e.target instanceof HTMLElement && e.target.closest('#pause')) return
      if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault()
      this.keys.add(e.code)
      if (!e.repeat) this.onAction(e.code)
    })
    window.addEventListener('keyup', (e) => this.keys.delete(e.code))
    window.addEventListener('blur', () => this.clear())
    window.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') document.body.classList.add('touch')
    })
  }
  bind(el: HTMLElement) {
    const code = el.dataset.key!
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault()
      el.setPointerCapture(e.pointerId)
      el.classList.add('held')
      this.touches.set(e.pointerId, code)
      this.onAction(code)
    })
    const release = (e: PointerEvent) => {
      this.touches.delete(e.pointerId)
      for (const held of this.touches.values()) if (held === code) return
      el.classList.remove('held')
    }
    el.addEventListener('pointerup', release)
    el.addEventListener('pointercancel', release)
    el.addEventListener('lostpointercapture', release)
    el.addEventListener('contextmenu', (e) => e.preventDefault())
  }
  down(code: string) {
    if (this.keys.has(code)) return true
    for (const value of this.touches.values()) if (value === code) return true
    return false
  }
  read(): Controls {
    return {
      drive:
        Number(this.down('KeyW') || this.down('ArrowUp')) -
        Number(this.down('KeyS') || this.down('ArrowDown')),
      steer:
        Number(this.down('KeyD') || this.down('ArrowRight')) -
        Number(this.down('KeyA') || this.down('ArrowLeft')),
      brake: this.down('Space'),
    }
  }
}
