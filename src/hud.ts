import { Vector3, type PerspectiveCamera } from 'three'
import { icon, type Icon } from './icons'
import type { Game } from './game'
import type { Input } from './input'
import { clamp } from './street'

const get = (id: string) => document.getElementById(id)!
const put = (id: string, value: string) => {
  const node = get(id)
  if (node.textContent !== value) node.textContent = value
}
function button(action: string, label: string, symbol: Icon) {
  return (
    '<button type="button" data-action="' +
    action +
    '" class="round" title="' +
    label +
    '" aria-label="' +
    label +
    '">' +
    icon(symbol) +
    '</button>'
  )
}
function pad(code: string, label: string, symbol: Icon) {
  return (
    '<button type="button" data-key="' + code + '" aria-label="' + label + '">' + icon(symbol) + '</button>'
  )
}
function dial() {
  let ticks = ''
  for (let i = 0; i <= 40; i++) {
    const angle = -126 + i * 6.3
    const big = i % 5 === 0
    ticks +=
      '<path transform="rotate(' +
      angle +
      ' 82 82)" d="M82 12v' +
      (big ? 11 : 6) +
      '" stroke-width="' +
      (big ? 2.5 : 1.4) +
      '" opacity="' +
      (big ? 1 : 0.64) +
      '"/>'
  }
  return `<svg viewBox="0 0 164 164" class="scale" aria-hidden="true" fill="none">
    <circle cx="82" cy="82" r="77.5" stroke="#fffc" stroke-width="1" opacity=".62"/>
    <circle cx="82" cy="82" r="77.5" stroke="#ffbe26" stroke-width="4" stroke-dasharray="341 500" transform="rotate(144 82 82)" opacity=".18"/>
    <circle id="arc" cx="82" cy="82" r="77.5" stroke="#ffbe26" stroke-width="4" stroke-dasharray="341 500" transform="rotate(144 82 82)" stroke-linecap="round"/>
    <g stroke="#fff9eb" stroke-linecap="round">${ticks}</g>
    <path id="needle" d="M82 7l4 19-4 7-4-7Z" fill="#ffc126"/>
  </svg>`
}
export class HUD {
  private previous = ''
  private target = new Vector3()
  private notice = ''
  private expiry = 0
  constructor(input: Input) {
    get('game').insertAdjacentHTML(
      'beforeend',
      `
      <div id="hud">
        <div id="mission" class="glass">
          <div class="objective-icon" id="objectiveIcon">${icon('passenger')}</div>
          <div><div id="location">Old Bhopal</div><strong id="task">Pick up passenger</strong></div>
        </div>
        <div id="stats" class="glass">
          <div>${icon('clock')}<span id="clock">05:26</span><small id="period">PM</small></div>
          <i></i>
          <div>${icon('cash')}<span id="cash">₹0</span></div>
        </div>
        <div id="actions">
          ${button('KeyM', 'Toggle sound (M)', 'sound')}
          ${button('KeyC', 'Switch camera (C)', 'camera')}
          ${button('Escape', 'Pause (Esc)', 'pause')}
        </div>
        <div id="marker"><div id="markerIcon">${icon('passenger')}</div><div id="distance"></div></div>
        <div id="prompt" role="status" hidden></div>
        <div id="meter" class="glass">
          <div id="fareRow"><span>Fare</span><strong id="fare">₹0</strong></div>
          <div id="fuelRow">${icon('fuel')}<div id="cells">${'<i></i>'.repeat(10)}</div><small id="fuel">100%</small></div>
        </div>
        <div id="speed">${dial()}<div class="reading"><b id="velocity">0</b><span>km/h</span></div><span id="gear">N</span></div>
        <div id="keys">
          <span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>Drive</span>
          <span><kbd>Space</kbd>Brake</span>
          <span><kbd>H</kbd>Horn</span><span><kbd>C</kbd>Camera</span>
        </div>
        <div id="touch">
          <div class="steering">${pad('KeyA', 'Steer left', 'left')}${pad('KeyD', 'Steer right', 'right')}${pad('KeyH', 'Horn', 'horn')}</div>
          <div class="pedals">${pad('KeyS', 'Reverse', 'down')}${pad('Space', 'Brake', 'brake')}${pad('KeyW', 'Accelerate', 'up')}</div>
        </div>
      </div>
      <dialog id="pause">
        <div class="identity"><span class="plate">MP 04</span><span>Bhopal Auto Wala</span></div>
        <h1>Ride paused</h1>
        <p>Stop inside the gold ring to pick up your passenger. Follow the arrows and stop in the green ring to collect the fare.</p>
        <div class="guide">
          <span><kbd>WASD</kbd> or <kbd>↑↓←→</kbd> Drive</span><span><kbd>Space</kbd> Brake</span>
          <span><kbd>H</kbd> Horn</span><span><kbd>C</kbd> Camera</span><span><kbd>M</kbd> Sound</span><span><kbd>R</kbd> Realign</span>
        </div>
        <div class="setting">Graphics<button type="button" data-action="Detail" id="detail" title="Switch graphics mode">High</button></div>
        <div class="pause-buttons">
          <button data-action="KeyR" id="reset">${icon('reset')} Realign</button>
          <button data-action="Escape" id="resume">${icon('play')} Resume</button>
        </div>
        <small><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a> · Old Bhopal street study</small>
      </dialog>`,
    )
    document.querySelectorAll<HTMLElement>('[data-key]').forEach((el) => input.bind(el))
    document.querySelectorAll<HTMLElement>('[data-action]').forEach((el) =>
      el.addEventListener('click', () => {
        input.onAction(el.dataset.action!)
        el.blur()
      }),
    )
    get('pause').addEventListener('cancel', (e) => {
      e.preventDefault()
    })
    this.sound(false)
    this.camera(false)
  }
  pause(open: boolean, fast: boolean, empty: boolean) {
    const dialog = get('pause') as HTMLDialogElement
    if (open && !dialog.open) dialog.showModal()
    else if (!open) dialog.close()
    put('detail', fast ? 'Performance' : 'High')
    get('reset').innerHTML = icon('reset') + (empty ? ' Refuel' : ' Realign')
  }
  camera(cockpit: boolean) {
    document.querySelector('[data-action="KeyC"]')!.setAttribute('aria-pressed', String(cockpit))
  }
  sound(muted: boolean) {
    const button = document.querySelector<HTMLElement>('[data-action="KeyM"]')!
    button.innerHTML = icon(muted ? 'mute' : 'sound')
    button.setAttribute('aria-pressed', String(!muted))
  }
  announce(message: string, now: number) {
    this.notice = message
    this.expiry = now + 1.72
  }
  update(g: Game, camera: PerspectiveCamera) {
    const speed = Math.abs(g.auto.speed)
    const kmh = Math.round(speed * 3.6)
    const progress = clamp(kmh / 32, 0, 1)
    const pickup = g.stage === 'pickup',
      driving = g.stage === 'driving'
    const obj = pickup
      ? 'Pick up passenger'
      : driving
        ? 'Drop off passenger'
        : g.stage === 'boarding'
          ? 'Boarding…'
          : g.stage === 'exiting'
            ? 'Dropping off…'
            : 'Fare collected'
    if (this.previous !== g.stage) {
      put('task', obj)
      put('location', driving || g.stage === 'exiting' ? g.trip.name : 'Old Bhopal')
      const glyph = icon(driving ? 'flag' : g.stage === 'turning' ? 'check' : 'passenger')
      get('objectiveIcon').innerHTML = get('markerIcon').innerHTML = glyph
      get('hud').classList.toggle('destination', !pickup && g.stage !== 'boarding')
      get('cash').classList.toggle('paid', g.stage === 'turning')
      this.previous = g.stage
    }
    put('velocity', String(kmh))
    put('gear', kmh === 0 ? 'N' : g.auto.speed < 0 ? 'R' : 'D')
    put('clock', g.clock)
    put('period', g.time < 720 ? 'AM' : 'PM')
    put('fare', '₹' + g.fare)
    put('cash', '₹' + g.cash)
    put('fuel', Math.ceil(g.fuel * 100) + '%')
    const cells = get('cells')
    for (let j = 0; j < 10; j++) cells.children[j].classList.toggle('empty', g.fuel <= j / 10)
    cells.classList.toggle('reserve', g.fuel < 0.2)
    get('arc').style.strokeDashoffset = String(341 - progress * 341)
    get('needle').setAttribute('transform', 'rotate(' + (-126 + progress * 252) + ' 82 82)')
    const distance = Math.round(g.distance)
    const touch =
      matchMedia('(any-pointer:coarse),(max-width:740px)').matches ||
      document.body.classList.contains('touch')
    const marker = get('marker')
    marker.hidden = g.locked || g.inside
    if (!marker.hidden) {
      const p = pickup ? g.rider : g.target
      camera.updateMatrixWorld()
      const target = this.target.set(p.x, pickup ? 2.084 : 1.26, -p.s).project(camera)
      const behind = target.z > 1
      // The distance label extends above the pin. Keep space for it
      // under the objective and between the two gauges in landscape.
      const landscape = innerHeight <= 520
      const slim = innerWidth <= 680
      const shortPhone = slim && !landscape && innerHeight <= 736
      const inset = touch && landscape
      const left = inset ? 181 : 41,
        right = innerWidth - (inset ? 136 : 41)
      const top = landscape ? 168 : shortPhone ? 232 : slim ? 194 : 217
      const floor =
        touch && !shortPhone && !landscape
          ? Math.min(innerHeight * 0.69, innerHeight - 249)
          : innerHeight * 0.69
      const x = clamp(
        behind ? (target.x > 0 ? 49 : innerWidth - 49) : ((target.x + 1) * innerWidth) / 2,
        left,
        right,
      )
      const y = clamp(
        behind ? innerHeight * 0.49 : ((1 - target.y) * innerHeight) / 2,
        top,
        Math.max(top, floor),
      )
      marker.classList.toggle('left', x > innerWidth * 0.5)
      marker.style.transform = 'translate3d(' + Math.round(x) + 'px,' + Math.round(y) + 'px,0)'
      put('distance', distance + ' m')
    }
    let prompt = ''
    if (!g.fuel) prompt = touch ? 'Out of fuel · Pause to refuel' : 'Out of fuel · R to refuel'
    else if (g.stage === 'turning') prompt = '+₹' + g.fare + '  ·  Turning around'
    else if (g.locked) prompt = g.stage === 'boarding' ? 'Passenger boarding' : 'Passenger getting out'
    else if (!g.aligned)
      prompt = touch ? 'Face the route · Pause to realign' : 'Face the route · R to realign'
    else if (g.past) prompt = touch ? 'Reverse into the ring' : 'Hold S to reverse into the ring'
    else if (g.inside) prompt = speed < 0.24 ? 'Hold still…' : touch ? 'Brake to stop' : 'Hold Space to stop'
    else if (g.distance < Math.max((speed * speed) / 18 + 2.4, 5))
      prompt = speed > 3.1 ? 'Brake now' : 'Stop inside the ring'
    else if (g.elapsed < this.expiry) prompt = this.notice
    get('prompt').hidden = !prompt
    put('prompt', prompt)
    get('keys').classList.toggle('dim', speed > 0.4 || g.locked || prompt !== '')
  }
}
