import * as T from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'

/** Same WebGL2 scene, skinning, atlas UVs and projected sun. On rasterizers
 * without hardware acceleration, avoid per-fragment GGX, PMREM and 9-tap
 * filtering. Keep a single shadow lookup and use interpolated direct light.
 * This mode is also available in the pause menu on battery-limited devices. */
export function softwareRenderer(renderer: T.WebGLRenderer) {
  const gl = renderer.getContext()
  const debug = gl.getExtension('WEBGL_debug_renderer_info')
  return (
    !!debug &&
    /SwiftShader|llvmpipe|Software Rasterizer/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL))
  )
}

type Lit = T.MeshStandardMaterial | T.MeshLambertMaterial
function quick(m: Lit, road: boolean) {
  const defines: Record<string, number> = {}
  if (m.map) defines.ATLAS = 1
  if (road) defines.ROAD = 1
  // A shader with an unconditional discard instruction prevents early-Z
  // rejection on software rasterizers, even when the cutoff is zero.
  if (m.alphaTest > 0) defines.ALPHA_CUTOUT = 1
  const gloss = m instanceof T.MeshStandardMaterial ? m.metalness : 0
  if (gloss > 0.29 && !road) defines.POLISHED = 1
  const shader = new T.ShaderMaterial({
    defines,
    lights: true,
    vertexColors: m.vertexColors,
    side: m.side,
    transparent: m.transparent,
    depthWrite: m.depthWrite,
    forceSinglePass: m.forceSinglePass,
    uniforms: {
      ...T.UniformsUtils.clone(T.UniformsLib.lights),
      atlas: { value: m.map },
      tint: { value: m.color },
      alpha: { value: m.opacity },
      emission: { value: m.emissive.clone().multiplyScalar(m.emissiveIntensity) },
      gloss: { value: gloss },
      cutout: { value: m.alphaTest },
    },
    vertexShader: `
      #include <common>
      #include <skinning_pars_vertex>
      varying vec2 st;
      varying vec3 pigment;
      varying vec4 lightData;
      varying vec3 shadow;
      #ifdef POLISHED
        varying vec3 reflected;
      #endif
      #ifdef USE_SHADOWMAP
        uniform mat4 directionalShadowMatrix[1];
      #endif
      void main(){
        st=uv;
        pigment=vec3(1.);
        #ifdef USE_COLOR
          pigment=color.rgb;
        #endif
        #ifdef USE_INSTANCING_COLOR
          pigment*=instanceColor;
        #endif
        vec3 objectNormal=normal;
        vec3 transformed=position;
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        #include <skinning_vertex>
        vec4 worldPos=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          worldPos=instanceMatrix*worldPos;
          objectNormal=mat3(instanceMatrix)*objectNormal;
        #endif
        worldPos=modelMatrix*worldPos;
        vec3 n=normalize(mat3(modelMatrix)*objectNormal);
        vec3 eye=cameraPosition-worldPos.xyz;
        vec3 sun=normalize(vec3(.216,.334,-1.));
        vec3 viewDirection=normalize(eye);
        vec3 halfway=normalize(sun+viewDirection);
        #ifdef POLISHED
          // Sky band, cool awnings and amber storefronts on the bent
          // fenders, bumper tubing and the windscreen.
          vec3 ray=reflect(-viewDirection,n);
          float grazing=1.-abs(dot(n,viewDirection));
          vec3 wall=mix(vec3(.16,.052,.013),vec3(.008,.051,.074),
            .5+.5*sin(ray.z*13.+ray.x*4.));
          reflected=mix(wall,vec3(.39,.422,.51),smoothstep(.04,.63,ray.y));
          reflected+=vec3(.52,.34,.14)*max(0.,1.-abs(ray.y-.27)*9.);
          reflected*=.35+.65*grazing*grazing;
        #endif
        lightData=vec4(max(0.,dot(n,sun)),n.y*.13+.411,
          pow(max(0.,dot(n,halfway)),55.), 1.-exp(-dot(eye,eye)*.000126));
        #ifdef USE_SHADOWMAP
          shadow=(directionalShadowMatrix[0]*vec4(worldPos.xyz+n*.031,1.)).xyz;
        #endif
        gl_Position=projectionMatrix*viewMatrix*worldPos;
      }`,
    fragmentShader: `
      varying vec2 st;
      varying vec3 pigment;
      varying vec4 lightData;
      varying vec3 shadow;
      #ifdef POLISHED
        varying vec3 reflected;
      #endif
      uniform sampler2D atlas;
      uniform vec3 tint,emission;
      uniform float gloss,alpha,cutout;
      #ifdef USE_SHADOWMAP
        uniform sampler2D directionalShadowMap[1];
      #endif
      void main(){
        vec4 tex=vec4(1.);
        #ifdef ATLAS
          tex=texture2D(atlas,st);
        #endif
        #ifdef ALPHA_CUTOUT
          if(tex.a<cutout)discard;
        #endif
        float visibility=1.;
        #ifdef USE_SHADOWMAP
          vec2 edges=abs(shadow.xy-.5);
          vec4 sm=texture2D(directionalShadowMap[0],shadow.xy);
          float depth=dot(sm,vec4(.99609375,.00389099,.0000152,0.));
          visibility=max(step(.5,max(edges.x,edges.y)),step(shadow.z-.00026,depth));
        #endif
        vec3 base = tex.rgb*tint;
        float specular=.038+gloss*.51;
        #ifdef ROAD
          base*=mix(vec3(.694),vec3(1.5,1.23,1.),pigment.r)*(1.-.69*pigment.g-pigment.b*.17);
          specular=.216+.37*pigment.g;
        #else
          base*=pigment;
        #endif
        vec3 sun=vec3(1.52,.79,.32)*visibility;
        vec3 energy=base*(lightData.y*vec3(1.04,.934,.92)+lightData.x*sun);
        energy+=lightData.z*specular*sun+emission*(.41+.59*tex.rgb);
        #ifdef POLISHED
          energy+=gloss*gloss*reflected;
        #endif
        gl_FragColor=vec4(mix(energy,vec3(1.,.63,.275),lightData.w),alpha*tex.a);
      }`,
  })
  return shader
}

export class FastPath {
  private target = new T.WebGLRenderTarget(1, 1)
  private blit = new FullScreenQuad(
    new T.ShaderMaterial({
      uniforms: { source: { value: this.target.texture } },
      vertexShader: 'varying vec2 st; void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `
      varying vec2 st;
      uniform sampler2D source;
      void main() {
        vec3 c=texture2D(source,st).rgb;
        // At low resolutions isolate thin diagonal edges and bring
        // contrast back to fine paint and road textures.
        vec2 unit=1./vec2(textureSize(source,0));
        vec3 a=texture2D(source,st+vec2(unit.x,0.)).rgb;
        vec3 b=texture2D(source,st-vec2(unit.x,0.)).rgb;
        vec3 u=texture2D(source,st+vec2(0.,unit.y)).rgb;
        vec3 d=texture2D(source,st-vec2(0.,unit.y)).rgb;
        vec3 diff=c-(a+b+u+d)*.25;
        vec3 lum=vec3(.2126,.7152,.0722);
        vec2 delta=abs(vec2(dot(a-b,lum),dot(u-d,lum)));
        float edge=smoothstep(.08,.32,min(delta.x,delta.y));
        c=clamp(c+mix(.164,-.46,edge)*clamp(diff,-.16,.16),0.,1.);
        vec3 highlight=smoothstep(vec3(.8),vec3(1.),c);
        c=clamp(c*(2.22*c+.071)/(c*(2.12*c+.592)+.192)+highlight*.172,0.,1.);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
    }),
  )
  private swaps: { mesh: T.Mesh; full: Lit; lean: T.ShaderMaterial }[] = []
  private active = false
  private lod: { obj: T.Mesh; high: T.BufferGeometry; low: T.BufferGeometry }[] = []
  setLOD(scene: T.Scene, models: T.Group) {
    scene.traverse((o) => {
      if (!(o instanceof T.Mesh)) return
      const variant = models.getObjectByName(o.name)
      if (variant instanceof T.Mesh) this.lod.push({ obj: o, high: o.geometry, low: variant.geometry })
    })
  }
  constructor(scene: T.Scene, hardware: boolean) {
    // Multisample the near silhouettes on hardware. SwiftShader uses
    // the single-sample target and the same tone and detail resolve.
    if (hardware) this.target.samples = 4
    scene.traverse((o) => {
      if (
        o instanceof T.Mesh &&
        (o.material instanceof T.MeshStandardMaterial || o.material instanceof T.MeshLambertMaterial)
      ) {
        this.swaps.push({ mesh: o, full: o.material, lean: quick(o.material, o.name === 'Asphalt') })
      }
    })
  }
  resize(w: number, h: number) {
    this.target.setSize(w, h)
  }
  use(fast: boolean) {
    if (this.active !== fast) {
      this.active = fast
      for (const { obj, high, low } of this.lod) obj.geometry = fast ? low : high
      for (const { mesh, full, lean } of this.swaps) mesh.material = fast ? lean : full
    }
  }
  render(r: T.WebGLRenderer, scene: T.Scene, c: T.Camera) {
    for (const { full, lean } of this.swaps) {
      lean.uniforms.emission.value.copy(full.emissive).multiplyScalar(full.emissiveIntensity)
    }
    r.setRenderTarget(this.target)
    r.render(scene, c)
    r.setRenderTarget(null)
    this.blit.render(r)
  }
}
