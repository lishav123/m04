import * as T from 'three'
import type { Assets } from './assets'
import type { Game } from '../game'
import { wheelPoints } from '../auto'
import { v } from './geometry'
import { steeringPivot } from './driver'

function display(w: number, h: number) {
  const el = document.createElement('canvas')
  el.width = w
  el.height = h
  const context = el.getContext('2d')!
  const map = new T.CanvasTexture(el)
  map.colorSpace = T.SRGBColorSpace
  const mat = new T.MeshBasicMaterial({ map })
  return { map, context, mat }
}

export class Rickshaw {
  root = new T.Group()
  body = new T.Group()
  private bar = new T.Group()
  private fork = new T.Group()
  private wheels!: T.InstancedMesh
  private wheel = new T.Object3D()
  private brake!: T.MeshStandardMaterial
  private fare = display(384, 192)
  private speed = display(384, 384)
  private digits = ''
  private kmh = -1

  constructor(assets: Assets) {
    this.root.name = 'MP04 TA 2847'
    this.body.name = 'Body'
    this.root.add(this.body)
    this.body.add(this.bar, this.fork)
    const paints = {
      Enamel: assets.material('paint', 0.414, 0.442, 0.425),
      Chrome: assets.material('paint', 0.317, 0.95, 0.38),
      Vinyl: assets.material('paint', 0.92, 0.075, 0.32),
      Canvas: assets.material('weave', 0.864, 0, 0.52),
      Handlebar: assets.material('paint', 0.67, 0.43, 0.53),
      Glass: new T.MeshStandardMaterial({
        color: 0xadc4bf,
        transparent: true,
        opacity: 0.161,
        metalness: 0.473,
        depthWrite: false,
        roughness: 0.14,
        envMapIntensity: 1.73,
        side: T.DoubleSide,
        forceSinglePass: true,
      }),
      Lettering: new T.MeshStandardMaterial({
        map: assets.tex('lettering'),
        alphaTest: 0.36,
        roughness: 0.54,
      }),
      BrakeLens: new T.MeshStandardMaterial({
        color: 0xdf1a0b,
        metalness: 0.25,
        roughness: 0.27,
        emissive: 0xff1e09,
      }),
      Headlight: new T.MeshStandardMaterial({
        color: 0xffffbb,
        emissive: 0xffc871,
        emissiveIntensity: 2.7,
        roughness: 0.15,
      }),
      Wheel: assets.material('paint', 0.87, 0.21, 0.45),
      Fork: assets.material('paint', 0.53, 0.51, 0.48),
    }
    paints.Chrome.envMapIntensity = 2.45
    paints.Enamel.envMapIntensity = 1.739
    paints.Fork.side = T.DoubleSide
    paints.Canvas.side = T.DoubleSide
    this.brake = paints.BrakeLens
    for (const [name, m] of Object.entries(paints)) {
      const part = assets.auto.scene.getObjectByName(name) as T.Mesh
      const mesh = new T.Mesh(part.geometry, m)
      mesh.name = name
      // Fill the depth buffer with the opaque vehicle before shading the
      // market behind it. This matters especially in the cockpit.
      if (!m.transparent) mesh.renderOrder = -4
      mesh.receiveShadow = true
      mesh.castShadow = ['Enamel', 'Vinyl', 'Canvas', 'Wheel'].includes(name)
      if (name === 'Handlebar' || name === 'Fork') {
        const pivot = name === 'Handlebar' ? this.bar : this.fork
        pivot.position.set(0, 0, name === 'Handlebar' ? steeringPivot : -0.97)
        mesh.position.copy(pivot.position).negate()
        pivot.add(mesh)
      } else if (name === 'Wheel') {
        this.wheels = new T.InstancedMesh(mesh.geometry, m, wheelPoints.length)
        this.wheels.name = name
        this.wheels.frustumCulled = false
        this.wheels.castShadow = this.wheels.receiveShadow = true
        this.wheels.instanceMatrix.setUsage(T.DynamicDrawUsage)
        this.wheels.renderOrder = -4
        this.root.add(this.wheels)
      } else this.body.add(mesh)
    }
    const face = new T.Mesh(new T.PlaneGeometry(0.191, 0.094), this.fare.mat)
    face.position.set(0.365, 0.996, -0.574)
    const dial = new T.Mesh(new T.CircleGeometry(0.093, 48), this.speed.mat)
    dial.position.set(0, 0.942, -0.581)
    dial.quaternion.setFromUnitVectors(v(0, 0, 1), v(0, 0.69, 0.72).normalize())
    this.body.add(face, dial)
  }
  private instruments(g: Game) {
    const amount = g.fare.toFixed(2)
    if (this.digits !== amount) {
      const c = this.fare.context
      c.fillStyle = '#081613'
      c.fillRect(0, 0, 384, 192)
      c.font = 'bold 35px sans-serif'
      c.fillStyle = '#ebdaa8'
      c.fillText('FARE  ₹', 16, 44)
      c.fillStyle = '#ff773c'
      c.fillText(amount === '0.00' ? 'FREE' : 'HIRED', 242, 44)
      c.font = 'bold 106px monospace'
      c.fillStyle = '#c6ff9e'
      c.textAlign = 'right'
      c.fillText(amount, 364, 153)
      c.textAlign = 'left'
      this.fare.map.needsUpdate = true
      this.digits = amount
    }
    const kmh = Math.round(Math.abs(g.auto.speed) * 3.6)
    if (kmh !== this.kmh) {
      const c = this.speed.context
      c.fillStyle = '#131514'
      c.fillRect(0, 0, 384, 384)
      c.textAlign = 'center'
      for (let i = 0; i < 31; i++) {
        c.save()
        c.translate(192, 192)
        const angle = (i / 30 - 0.5) * 4.61
        c.rotate(angle)
        c.fillStyle = i > 23 ? '#ff684a' : '#e7d8b1'
        c.fillRect(-2, -174, i % 5 ? 3 : 6, i % 5 ? 13 : 27)
        if (i % 5 === 0) {
          c.translate(0, -117)
          c.rotate(-angle)
          c.font = 'bold 34px sans-serif'
          c.fillText(String(i * 2), 0, 12)
        }
        c.restore()
      }
      c.font = 'bold 27px sans-serif'
      c.fillStyle = '#ffecc2'
      c.fillText('km/h', 192, 264)
      c.save()
      c.translate(192, 192)
      c.rotate((kmh / 60 - 0.5) * 4.61)
      c.fillStyle = '#fe5319'
      c.fillRect(-4, -153, 8, 186)
      c.restore()
      c.fillStyle = '#ad8d5a'
      c.beginPath()
      c.arc(192, 192, 17, 0, Math.PI * 2)
      c.fill()
      this.speed.map.needsUpdate = true
      this.kmh = kmh
    }
  }
  update(game: Game, cockpit: boolean) {
    const a = game.auto
    this.root.position.set(a.x, 0, -a.s)
    this.root.rotation.y = -a.yaw
    this.body.rotation.set(a.pitch, 0, a.roll)
    this.body.position.y = a.heave + 0.0013 * Math.sin(game.elapsed * 32)
    this.bar.rotation.y = this.fork.rotation.y = -a.steer
    for (const [i, [x, z]] of wheelPoints.entries()) {
      this.wheel.rotation.set(-a.spin, i === 0 ? -a.steer : 0, 0, 'YXZ')
      this.wheel.position.set(x, Math.max(0.215, a.wheels[i]), z)
      this.wheel.updateMatrix()
      this.wheels.setMatrixAt(i, this.wheel.matrix)
    }
    this.wheels.instanceMatrix.needsUpdate = true
    this.brake.emissiveIntensity = a.braking ? 2.43 : 0.22
    if (cockpit) this.instruments(game)
  }
}
