import * as T from 'three'
import type { Auto } from '../auto'
import type { Assets } from './assets'
import type { Bazaar } from './bazaar'
import { StreetRange } from './geometry'

/** Two side viewpoints into a single reduced copy of the static market.
 * Render the real curved street, stalls and signs from the moving mirror
 * mounts. At this size we can skip actors, shadows and material maps other
 * than lettering. The pair costs two offscreen draws and two glass faces.
 */
export class RearView {
  private scene = new T.Scene()
  private camera = new T.PerspectiveCamera(53, 1.4, 0.14, 39)
  private mounts = new T.Group()
  private range: StreetRange
  private panels = [-1, 1].map((side) => {
    const buffer = new T.WebGLRenderTarget(168, 120)
    const glass = new T.Mesh(
      new T.PlaneGeometry(0.134, 0.094),
      new T.MeshBasicMaterial({ map: buffer.texture }),
    )
    glass.name = 'Side mirror'
    glass.rotation.y = -side * 0.32
    glass.position.set(side * 0.742, 1.344, -0.626)
    glass.translateZ(0.0074)
    // A driver's left is screen left even while looking behind.
    buffer.texture.offset.x = 1
    buffer.texture.repeat.x = -1
    this.mounts.add(glass)
    return { side, glass, buffer }
  })
  constructor(bazaar: Bazaar, assets: Assets, body: T.Group) {
    body.add(this.mounts)
    const parts: { g: T.BufferGeometry; pose: T.Matrix4; layer: number }[] = []
    const models = [
      'Facade0',
      'Facade1',
      'Facade2',
      'Facade3',
      'Facade4',
      'Facade5',
      'Chai',
      'Fruit',
      'Crate',
      'Utility',
    ]
    for (const key of models) {
      const g = (assets.lod.scene.getObjectByName(key) as T.Mesh).geometry
      for (const { matrix } of bazaar.batches.instances(key)) parts.push({ g, pose: matrix, layer: -1 })
    }
    const layers = ['Signboards 0', 'Signboards 1', 'Signboards 2', 'Provisions', 'Asphalt']
    const extras = ['Awnings', 'Broken kerbs and slabs', 'Drains', 'Limestone']
    for (const key of [...layers, ...extras]) {
      const src = bazaar.root.getObjectByName(key) as T.Mesh
      parts.push({ g: src.geometry, pose: src.matrix, layer: layers.indexOf(key) })
    }
    const vertices = parts.reduce((n, { g }) => n + g.attributes.position.count, 0)
    const indices = parts.reduce((n, { g }) => n + g.index!.count, 0)
    const position = new T.BufferAttribute(new Float32Array(vertices * 3), 3)
    const color = new T.BufferAttribute(new Float32Array(vertices * 3), 3)
    const atlas = new T.BufferAttribute(new Float32Array(vertices * 3), 3)
    const triangles = new Uint32Array(indices)
    const p = new T.Vector3(),
      n = new T.Vector3(),
      t = new T.Color()
    const light = new T.Vector3(0.216, 0.334, -1).normalize()
    let base = 0,
      j = 0
    for (const { g, pose, layer } of parts) {
      const attr = g.attributes
      for (let i = 0; i < attr.position.count; i++) {
        p.fromBufferAttribute(attr.position, i).applyMatrix4(pose)
        position.setXYZ(base + i, p.x, p.y, p.z)
        n.fromBufferAttribute(attr.normal, i).transformDirection(pose)
        if (layer === 4) t.set(0x908686).multiplyScalar(1.19 - attr.color.getY(i) * 0.61)
        else if (layer >= 0) t.set(0xffffff)
        else t.fromBufferAttribute(attr.color, i)
        const lum = layer === 3 ? 0.51 : 0.573 + 0.77 * Math.max(0, n.dot(light))
        color.setXYZ(base + i, t.r * lum, t.g * lum, t.b * lum)
        atlas.setXYZ(base + i, attr.uv.getX(i), attr.uv.getY(i), layer)
      }
      const ix = g.index!
      for (let i = 0; i < ix.count; i++) triangles[j++] = ix.getX(i) + base
      base += attr.position.count
    }
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', position)
    geometry.setAttribute('color', color)
    geometry.setAttribute('atlas', atlas)
    geometry.setIndex(new T.BufferAttribute(triangles, 1))
    this.range = new StreetRange(geometry, 32, 2)
    const sky = new T.Color(0xffd7ab)
    this.scene.background = sky
    const material = new T.ShaderMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      uniforms: {
        shops0: { value: assets.tex('shops0') },
        shops1: { value: assets.tex('shops1') },
        shops2: { value: assets.tex('shops2') },
        shelves: { value: assets.tex('shelves') },
        sky: { value: sky },
        asphalt: { value: assets.tex('asphalt') },
      },
      vertexShader: `
        attribute vec3 atlas;
        varying vec3 ink, location;
        void main(){
          ink=color;
          location=atlas;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader: `
        varying vec3 ink, location;
        uniform vec3 sky;
        uniform sampler2D shops0, shops1, shops2, shelves, asphalt;
        void main(){
          vec3 c=ink;
          if(location.z>3.5)c*=texture2D(asphalt,location.xy).rgb*4.;
          else if(location.z>-.5){
            if(location.z<.5)c*=texture2D(shops0,location.xy).rgb;
            else if(location.z<1.5)c*=texture2D(shops1,location.xy).rgb;
            else if(location.z<2.5)c*=texture2D(shops2,location.xy).rgb;
            else c*=texture2D(shelves,location.xy).rgb;
          }
          float d=1./gl_FragCoord.w;
          vec3 reflected=mix(c,sky,smoothstep(4.,33.,d));
          gl_FragColor=vec4(reflected*vec3(.87,.94,1.)+vec3(.022,.027,.033),1.);
        }`,
    })
    this.scene.add(new T.Mesh(geometry, material))
  }
  render(r: T.WebGLRenderer, a: Auto, visible: boolean) {
    this.mounts.visible = visible
    if (!visible) return
    this.range.update(a.s, -Math.cos(a.yaw), true)
    for (const { glass, buffer, side } of this.panels) {
      glass.getWorldPosition(this.camera.position)
      this.camera.rotation.set(-0.096 - 0.42 * a.pitch, Math.PI - a.yaw + side * 0.31, a.roll * 0.56, 'YXZ')
      r.setRenderTarget(buffer)
      r.render(this.scene, this.camera)
    }
    r.setRenderTarget(null)
  }
}
