import './style.css'
import * as THREE from 'three'
import RAPIER from '@dimforge/rapier3d-compat'
import { Game } from './game'
import { CameraRig } from './camera'
import { Input } from './input'
import { HUD } from './hud'
import { StreetAudio } from './audio'
import { step } from './auto'
import { Assets } from './render/assets'
import { Bazaar } from './render/bazaar'
import { Lighting } from './render/lighting'
import { RearView } from './render/rear-view'
import { Rickshaw } from './render/rickshaw'
import { Crowd } from './render/people'
import { Route } from './render/navigation'
import { dimensions, RenderScale } from './render/resolution'
import { softwareRenderer } from './render/fast'

async function init() {
  const canvas = document.querySelector<HTMLCanvasElement>('#street')!
  const params = new URLSearchParams(location.search)
  // Opt into the local rasterizer on computers whose WebGL2 driver is
  // emulated. Ordinary visits always try the hardware WebGL2 path first.
  const context =
    params.get('renderer') === 'cpu'
      ? null
      : canvas.getContext('webgl2', { antialias: true, powerPreference: 'high-performance' })
  const renderer = context
    ? new THREE.WebGLRenderer({ canvas, context, antialias: true, powerPreference: 'high-performance' })
    : null
  const scene = new THREE.Scene()
  const rig = new CameraRig()
  const lighting = renderer ? new Lighting(renderer, scene, rig.camera) : null
  const qa = params.has('qa') && import.meta.env.DEV
  const software = renderer && softwareRenderer(renderer)
  const hasHDR =
    !renderer ||
    renderer.extensions.has('EXT_color_buffer_float') ||
    renderer.extensions.has('EXT_color_buffer_half_float')
  let fast = !renderer || software || matchMedia('(pointer:coarse)').matches
  if (params.get('quality') === 'high') fast = false
  if (params.get('quality') === 'performance' || !hasHDR) fast = true
  // Performance uses a compact reflection shader, and can skip the HDR
  // conversion entirely until the player explicitly switches to High.
  let environment = fast ? undefined : lighting?.environment()
  const [assets] = await Promise.all([new Assets().load(), RAPIER.init(), environment, document.fonts.ready])
  // Anisotropic lookups are particularly expensive in software.
  const sampling = [...assets.textures.values()].map((t) => ({ t, max: t.anisotropy }))
  function filter() {
    if (!software) return
    for (const { t, max } of sampling) {
      // Keep slanted type legible. Tangent-space and ORM maps do not
      // benefit enough to justify anisotropic derivatives in software.
      t.anisotropy = fast ? 1 : Math.min(t.name.startsWith('shops') || t.name === 'lettering' ? 2 : 1, max)
      t.needsUpdate = true
    }
  }
  filter()
  const game = new Game()
  const bazaar = new Bazaar(assets)
  const player = new Rickshaw(assets)
  const crowd = new Crowd(assets, game, player.body)
  const route = new Route()
  scene.add(bazaar.root, player.root, crowd.root, route.root)
  lighting?.install(assets.lod.scene)
  const cpu = renderer
    ? null
    : await (await import('./render/cpu')).cpuRenderer(canvas, scene, assets.lod.scene)
  document.body.dataset.renderer = cpu ? 'cpu' : 'webgl2'
  const input = new Input()
  const hud = new HUD(input)
  if (!hasHDR) {
    const quality = document.querySelector<HTMLButtonElement>('#detail')!
    quality.disabled = true
    quality.title = 'High requires a floating-point render target'
  }
  const audio = new StreetAudio()
  let last = performance.now(),
    bank = 0,
    paused = false
  let driving = false,
    rest = 0,
    dirty = true
  const scale = new RenderScale()
  const hardware = renderer && !software && !qa
  function resize() {
    const budget = hardware ? scale.budget(fast) : fast ? (driving ? 218000 : 1100000) : 2304000
    const [w, h] = qa
      ? [innerWidth, innerHeight]
      : dimensions(innerWidth, innerHeight, devicePixelRatio, budget)
    renderer?.setSize(w, h, false)
    lighting?.resize(w, h, hardware ? budget : 2359296)
    cpu?.resize(w, h)
    dirty = true
  }
  resize()
  window.addEventListener('resize', resize)
  function pause(p: boolean) {
    paused = p
    last = performance.now()
    input.clear()
    audio.pause(p)
    hud.pause(p, fast, !game.fuel)
    const reset = document.getElementById('reset') as HTMLButtonElement
    reset.disabled = game.locked
  }
  input.onAction = (code) => {
    if (code === 'Escape' || code === 'KeyP') {
      pause(!paused)
      return
    }
    if (code === 'Detail') {
      fast = !fast
      scale.reset()
      if (!fast && !environment && lighting) {
        environment = lighting.environment()
        environment.then(() => {
          dirty = true
        })
      }
      filter()
      resize()
      pause(true)
      return
    }
    if (code === 'KeyR' && !game.locked) {
      game.recover()
      rig.update(game.auto, 0, true)
      pause(false)
      return
    }
    if (paused) return
    if (code === 'KeyM') {
      audio.muted = !audio.muted
      hud.sound(audio.muted)
      audio.pause(false)
    }
    if (code === 'KeyC') {
      rig.cockpit = !rig.cockpit
      hud.camera(rig.cockpit)
    }
    audio.gesture(code === 'KeyH')
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && !qa) pause(true)
  })
  let mirrors: RearView | undefined
  const draw = (dt: number, low = fast, external = false) => {
    if (!external) rig.update(game.auto, dt)
    bazaar.update(game, low, renderer ? rig.camera : undefined)
    player.update(game, rig.cockpit)
    crowd.update(game, dt, rig.cockpit, low)
    route.update(game)
    hud.update(game, rig.camera)
    const reflected = rig.cockpit && !low && rig.camera.aspect > 1.14
    if (reflected && renderer) mirrors ??= new RearView(bazaar, assets, player.body)
    lighting?.render(game, rig.camera, low, mirrors, reflected)
    cpu?.render(game, rig.camera, low)
    dirty = false
  }
  draw(0)
  document.getElementById('loading')!.remove()
  document.body.classList.add('ready')
  if (import.meta.env.DEV && (qa || params.has('profile'))) {
    Object.assign(window, {
      mp: {
        cpu,
        crowd,
        game,
        rig,
        bazaar,
        lighting,
        player,
        renderer,
        scene,
        draw,
        hud,
        audio,
        route,
        input,
      },
    })
    if (qa) return
  }
  // Do not queue a train of stale game frames on a software GPU. Keep polling
  // input and stepping physics while the last frame finishes.
  const gl = context
  let fence: WebGLSync | null = gl && software ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null
  let sinceDraw = 0
  last = performance.now()
  function frame(now: number) {
    if (!renderer) requestAnimationFrame(frame)
    if (paused) {
      if (dirty) draw(0)
      return
    }
    const dt = Math.min(software ? 0.34 : 0.2, Math.max(0, (now - last) / 1000))
    last = now
    bank += dt
    sinceDraw += dt
    if (hardware && scale.observe(dt)) resize()
    const control = input.read()
    if (fast && (software || cpu)) {
      rest = game.locked || Math.abs(game.auto.speed) > 0.1 || control.drive !== 0 ? 0 : rest + dt
      if (driving !== (rest < 1.5 && (driving || control.drive !== 0 || game.locked))) {
        driving = !driving
        resize()
      }
    }
    while (bank >= step) {
      game.tick(control)
      bank -= step
    }
    if (fence && gl) {
      const state = gl.clientWaitSync(fence, 0, 0)
      if (state === gl.TIMEOUT_EXPIRED) return
      gl.deleteSync(fence)
      fence = null
    }
    draw(sinceDraw)
    sinceDraw = 0
    audio.update(game, control.drive !== 0, input.down('KeyH'))
    if (software && gl) fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
  }
  if (renderer) renderer.setAnimationLoop(frame)
  else requestAnimationFrame(frame)
}
init().catch((error) => {
  console.error(error)
  const el = document.getElementById('loading')
  if (el) el.textContent = 'Could not load the bazaar. Check WebGL2 and reload.'
})
