import type { Controls } from './auto'

export class Input {
  keys = new Set<string>()
  onAction: (code:string)=>void = ()=>{}
  constructor() {
    window.addEventListener('keydown',e=>{
      if(e.ctrlKey || e.metaKey || e.altKey) return
      if(e.code.startsWith('Arrow') || e.code==='Space') e.preventDefault()
      this.keys.add(e.code)
      if(!e.repeat) this.onAction(e.code)
    })
    window.addEventListener('keyup', e=>this.keys.delete(e.code))
    window.addEventListener('blur',()=>this.keys.clear())
  }
  read(): Controls {
    const k = this.keys
    return {
      drive: Number(k.has('KeyW')||k.has('ArrowUp'))-Number(k.has('KeyS')||k.has('ArrowDown')),
      steer: Number(k.has('KeyD')||k.has('ArrowRight'))-Number(k.has('KeyA')||k.has('ArrowLeft')),
      brake: k.has('Space'),
    }
  }
}
