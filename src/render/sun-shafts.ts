import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'
import { Vector3, Vector2, Vector4, type Texture, type PerspectiveCamera } from 'three'

/** Short-range scattering through gaps in the roofline. Use the bloom
 * threshold texture as the light mask, so a roof or a closed shutter
 * blocks the source, with no separate scene render. Operate in linear HDR. */
export class SunShafts extends ShaderPass {
  constructor(mask: Texture) {
    super({
      uniforms: {
        tDiffuse: { value: null },
        bright: { value: null },
        sunPosition: { value: new Vector3() },
        sceneDepth: { value: null },
        projection: { value: new Vector4() },
        pixels: { value: new Vector2() },
      },
      vertexShader: `
        varying vec2 st;
        void main(){
          st=uv;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader: `
        varying vec2 st;
        uniform sampler2D tDiffuse, bright, sceneDepth;
        uniform vec3 sunPosition;
        uniform vec4 projection;
        uniform vec2 pixels;

        // Reconstruct view-space positions from the camera's actual depth
        // range. Read at texel centres to avoid fictitious surface slopes.
        vec3 at(vec2 uv){
          float z = texture2D(sceneDepth,uv).r;
          float d = projection.z*projection.w / mix(projection.w,projection.z,z);
          return vec3((2.*uv-1.)*projection.xy,-1.)*d;
        }
        float contact(vec3 point, vec3 normal, vec2 offset){
          vec3 diff=at(st+offset)-point;
          float d2=dot(diff,diff);
          float toward=max(0.,dot(normal,diff)*inversesqrt(d2+.000012)-.095);
          return toward*(1.-smoothstep(.009,.159,d2));
        }
        float occlusion(){
          vec3 p=at(st);
          vec3 gradient=cross(dFdx(p),dFdy(p));
          if(p.z < -35. || dot(gradient,gradient)<1.e-18)return 0.;
          vec3 n=normalize(gradient);
          float scale=clamp(.068*pixels.y/(-p.z*projection.y),2.,27.);
          vec2 stepNear=vec2(max(1.,floor(scale*.36)))/pixels;
          vec2 stepFar=vec2(max(2.,floor(scale*.71)))/pixels;
          float sum=contact(p,n,vec2(stepNear.x,0.))+contact(p,n,vec2(-stepNear.x,0.))
            +contact(p,n,vec2(0.,stepNear.y))+contact(p,n,vec2(0.,-stepNear.y))
            +contact(p,n,stepFar)+contact(p,n,-stepFar)
            +contact(p,n,stepFar*vec2(-1.,1.))+contact(p,n,stepFar*vec2(1.,-1.));
          return min(.345, sum*.143)*(1.-smoothstep(20.,35.,-p.z));
        }
        void main(){
          vec4 scene=texture2D(tDiffuse,st);
          scene.rgb*=1.-occlusion();
          vec2 delta=sunPosition.xy-st;
          float reach=1.-smoothstep(.06,.54,length(delta));
          if(reach>0. && sunPosition.z>0.){
            float sum=0.;
            float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005838))));
            for(int i=0;i<10;i++){
              float s=.11+.076*(float(i)+jitter);
              vec2 pos=st+delta*s;
              float light=texture2D(bright,pos).r;
              sum+=smoothstep(1.14,2.54,light);
            }
            scene.rgb+=vec3(.0062,.0033,.0012)*sum*reach*sunPosition.z;
          }
          gl_FragColor=scene;
        }`,
    })
    this.uniforms.bright.value = mask
  }
  update(direction: Vector3, camera: PerspectiveCamera, depth: Texture, resolution: Vector2) {
    const projection = camera.projectionMatrix.elements
    this.uniforms.projection.value.set(1 / projection[0], 1 / projection[5], camera.near, camera.far)
    this.uniforms.pixels.value.copy(resolution)
    this.uniforms.sceneDepth.value = depth
    camera.updateMatrixWorld()
    const p = this.uniforms.sunPosition.value as Vector3
    p.copy(direction).add(camera.position).project(camera)
    const fade = 1 - Math.min(1, Math.max(0, (Math.max(Math.abs(p.x), Math.abs(p.y)) - 0.9) * 5))
    p.set(p.x * 0.5 + 0.5, p.y * 0.5 + 0.5, p.z < 1 ? fade : 0)
  }
}
