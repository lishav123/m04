import type { RearView } from './rear-view'
import { FastPath, softwareRenderer } from './fast'
import { SunShafts } from './sun-shafts'
import * as T from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { ClarityPass } from './clarity'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { random } from '../street'
import type { Game } from '../game'
import { v } from './geometry'

export class Lighting {
  sun = new T.DirectionalLight(0xffb870, 4.82)
  private direction = v(0.216, 0.334, -1).normalize()
  private composer: EffectComposer
  private bloom: UnrealBloomPass
  private sky: T.Mesh
  private rays: SunShafts
  private dust: T.Points<T.BufferGeometry, T.ShaderMaterial>
  private frame = 0
  private fast?: FastPath
  private software: boolean
  private low?: boolean
  readonly resolution = new T.Vector2()
  constructor(
    private renderer: T.WebGLRenderer,
    private scene: T.Scene,
    camera: T.PerspectiveCamera,
  ) {
    this.software = softwareRenderer(renderer)
    renderer.outputColorSpace = T.SRGBColorSpace
    renderer.toneMapping = T.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.05
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = T.PCFSoftShadowMap
    renderer.info.autoReset = false
    const sky = new T.ShaderMaterial({
      depthWrite: false,
      side: T.BackSide,
      uniforms: { sunDir: { value: this.direction } },
      vertexShader: `
        varying vec3 dir;
        void main(){
          dir = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
        }`,
      fragmentShader: `
        uniform vec3 sunDir;
        varying vec3 dir;
        float hash(vec2 q){
          vec3 p=fract(vec3(q.xyx)*.1031);
          p+=dot(p,p.yzx+33.33);
          return fract((p.x+p.y)*p.z);
        }
        float noise(vec2 p) {
          vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
          return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
            mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);
        }
        void main(){
          vec3 d=normalize(dir);
          float h=max(d.y,0.);
          float sun=max(0.,dot(d,sunDir));
          vec3 c=mix(vec3(2.16,.739,.127),vec3(.098,.31,.636),smoothstep(.097,.492,h));
          c=mix(c,vec3(.061,.269,.48),smoothstep(.55,.971,h));
          vec2 p = d.xz/(.18+h)*vec2(2.,7.);
          float clouds=noise(p)+.51*noise(2.1*p)+.25*noise(4.5*p)+.13*noise(9.*p);
          c+=vec3(1.26,.543,.191)*smoothstep(.931,1.51,clouds)*(.28+.717*sun);
          c+=vec3(.495,.22,.067)*pow(sun,31.)+vec3(2.32,1.08,.249)*pow(sun,338.);
          c+=vec3(28.,14.,3.9)*smoothstep(.99969,.99981,sun);
          gl_FragColor=vec4(c,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    })
    this.sky = new T.Mesh(new T.SphereGeometry(182, 32, 16), sky)
    this.sky.renderOrder = 10
    this.sky.frustumCulled = false
    scene.fog = new T.FogExp2(0xffc482, 0.00907)
    const hemi = new T.HemisphereLight(0xe5ecff, 0xab867c, 0.82)
    const sun = this.sun
    sun.castShadow = true
    Object.assign(sun.shadow.camera, {
      left: -22.5,
      right: 22.5,
      top: 22.5,
      bottom: -22.5,
      near: 1,
      far: 112,
    })
    sun.shadow.camera.updateProjectionMatrix()
    sun.shadow.mapSize.set(2048, 2048)
    sun.shadow.bias = -0.00017
    sun.shadow.normalBias = 0.021
    sun.shadow.radius = 2
    scene.add(this.sky, sun, sun.target, hemi)
    const r = random(445)
    const dots = new T.BufferGeometry()
    const locations = []
    for (let i = 0; i < 240; i++) locations.push((r() - 0.5) * 8, r() * 6, -r() * 22)
    dots.setAttribute('position', new T.Float32BufferAttribute(locations, 3))
    this.dust = new T.Points(
      dots,
      new T.ShaderMaterial({
        uniforms: { clock: { value: 0 } },
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        vertexShader: `
        uniform float clock;
        varying float brightness;
        void main(){
          vec3 p=position;
          p.x+=sin(p.z+clock*.37)*.37;
          p.y+=sin(p.x*6.+clock*.679)*.241;
          vec4 eye=modelViewMatrix*vec4(p,1.);
          gl_Position=projectionMatrix*eye;
          gl_PointSize=clamp(15./max(.3,-eye.z),1.13,4.2);
          brightness=.59*smoothstep(.21,1.,sin(clock*.79+p.y*8.4))*smoothstep(.0,3.,-eye.z);
        }`,
        fragmentShader: `
        varying float brightness;
        void main(){
          float s=1.-smoothstep(.0,.51,length(gl_PointCoord-.5));
          gl_FragColor=vec4(1.,.76,.41,s*brightness);
        }`,
      }),
    )
    scene.add(this.dust)
    // Sample the existing depth attachment for contact shading. There
    // is no second geometry or normal pass.
    this.composer = new EffectComposer(
      renderer,
      new T.WebGLRenderTarget(1, 1, {
        type: T.HalfFloatType,
        depthTexture: new T.DepthTexture(1, 1),
      }),
    )
    this.composer.addPass(new RenderPass(scene, camera))
    this.bloom = new UnrealBloomPass(new T.Vector2(512, 288), 0.163, 0.24, 1.21)
    this.composer.addPass(this.bloom)
    this.rays = new SunShafts(this.bloom.renderTargetBright.texture)
    this.composer.addPass(this.rays)
    this.composer.addPass(new OutputPass())
    this.composer.addPass(new ClarityPass())
  }
  async environment() {
    const generator = new T.PMREMGenerator(this.renderer)
    const hdr = Object.values(
      import.meta.glob<string>('../../.cloud-cache/hdri/golden_hour_1k.hdr', {
        query: '?url',
        import: 'default',
        eager: true,
      }),
    )[0]
    if (hdr) {
      try {
        const tex = await new RGBELoader().loadAsync(hdr)
        this.scene.environment = generator.fromEquirectangular(tex).texture
        tex.dispose()
      } catch {
        /* Corrupt optional HDR: use the studio below. */
      }
    }
    if (!this.scene.environment) {
      const room = new RoomEnvironment()
      // Warm storefronts and cool gaps in the row of windows break up
      // the studio reflections along the steelwork and curved enamel.
      const panel = new T.PlaneGeometry(1, 1)
      const tints = [0xffd086, 0x3f7c88, 0xd04a16, 0xffcf99, 0x235759]
      for (const side of [-1, 1]) {
        for (let i = 0; i < 9; i++) {
          const color = new T.Color(tints[(i + (side + 1)) % 5]).multiplyScalar(i % 3 === 0 ? 2.7 : 0.47)
          const strip = new T.Mesh(panel, new T.MeshBasicMaterial({ color, side: T.DoubleSide }))
          strip.rotation.y = Math.PI / 2
          strip.scale.set(1.4, 1.36, 1)
          strip.position.set(side * 4.1, 1.56, i * 1.615 - 6.36)
          room.add(strip)
        }
      }
      this.scene.environment = generator.fromScene(room, 0.026).texture
      room.dispose()
    }
    generator.dispose()
    this.scene.environmentIntensity = 0.309
  }
  install(lods: T.Group) {
    this.fast = new FastPath(this.scene, !this.software)
    this.fast.setLOD(this.scene, lods)
  }
  resize(w: number, h: number, budget: number) {
    this.fast!.resize(w, h)
    // Resolve small framebuffers from a higher internal resolution.
    // High renders a 720p viewport at 1080p internally, then downsamples.
    const samples = Math.max(1, Math.min(1.5, Math.sqrt(budget / (w * h))))
    const x = Math.round(w * samples),
      y = Math.round(h * samples)
    this.resolution.set(x, y)
    this.composer.setSize(x, y)
    this.bloom.setSize(x * 0.54, y * 0.54)
  }
  render(game: Game, camera: T.PerspectiveCamera, low = false, mirrors?: RearView, reflected = false) {
    const p = game.auto
    this.sky.position.copy(camera.position)
    this.dust.material.uniforms.clock.value = game.elapsed
    this.dust.position.set(p.x, 0, -p.s + 4)
    const aim = this.sun.target.position
    // Reserve the full 2048 map for the high preset. Performance mode
    // favors lower memory traffic on phones and software GPUs.
    const size = low ? (this.software ? 768 : 1024) : 2048
    const snap = 45 / size
    aim.set(Math.round(p.x / snap) * snap, 1, -Math.round(p.s / snap) * snap)
    this.sun.position.copy(aim).addScaledVector(this.direction, 55)
    this.renderer.info.reset()
    mirrors?.render(this.renderer, p, reflected)
    if (this.low !== low) {
      this.low = low
      if (this.sun.shadow.mapSize.x !== size) {
        this.sun.shadow.mapSize.set(size, size)
        this.sun.shadow.map?.dispose()
        this.sun.shadow.map = null
      }
      this.frame = 0
    }
    this.sun.shadow.autoUpdate = !low
    this.sun.shadow.needsUpdate = !low || this.frame++ % 3 === 0
    this.fast!.use(low)
    if (low) this.fast!.render(this.renderer, this.scene, camera)
    else {
      this.rays.update(this.direction, camera, this.composer.readBuffer.depthTexture!, this.resolution)
      this.composer.render()
    }
  }
}
