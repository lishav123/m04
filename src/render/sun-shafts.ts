import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js'
import { Vector3, type Texture, type PerspectiveCamera } from 'three'

/** Short-range scattering through gaps in the roofline. Use the bloom
 * threshold texture as the light mask, so a roof or a closed shutter
 * blocks the source, with no separate scene render. Operate in linear HDR. */
export class SunShafts extends ShaderPass {
  constructor(mask:Texture){
    super({
      uniforms:{tDiffuse:{value:null},bright:{value:null},sunPosition:{value:new Vector3()}},
      vertexShader:`
        varying vec2 st;
        void main(){
          st=uv;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        varying vec2 st;
        uniform sampler2D tDiffuse, bright;
        uniform vec3 sunPosition;
        void main(){
          vec4 scene=texture2D(tDiffuse,st);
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
        }`
    })
    this.uniforms.bright.value=mask
  }
  update(direction:Vector3,camera:PerspectiveCamera) {
    camera.updateMatrixWorld()
    const p=this.uniforms.sunPosition.value as Vector3
    p.copy(direction).add(camera.position).project(camera)
    const fade=1-Math.min(1,Math.max(0,(Math.max(Math.abs(p.x),Math.abs(p.y))-.9)*5))
    p.set(p.x*.5+.5,p.y*.5+.5,p.z<1 ? fade:0)
    this.enabled=p.z>0
  }
}
