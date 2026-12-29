import { FXAAPass } from 'three/addons/postprocessing/FXAAPass.js'

/**
 * Apply a small local contrast correction while resolving the supersampled
 * image. Limit the correction near silhouettes so thin wires and lit signs
 * do not acquire a dark halo. The interface stays in CSS pixel space.
 */
export class ClarityPass extends FXAAPass {
  constructor() {
    super()
    this.material.fragmentShader = this.material.fragmentShader
      .replace('float _SubpixelBlending = 1.0;', 'float _SubpixelBlending = 0.72;')
      .replace(
        'gl_FragColor = ApplyFXAA( tDiffuse, resolution.xy, vUv );',
        `
        vec2 x = vec2(resolution.x,0.);
        vec2 y = vec2(0.,resolution.y);
        vec3 mid=texture(tDiffuse,vUv).rgb;
        vec3 a=texture(tDiffuse,vUv+x).rgb;
        vec3 b=texture(tDiffuse,vUv-x).rgb;
        vec3 c=texture(tDiffuse,vUv+y).rgb;
        vec3 d=texture(tDiffuse,vUv-y).rgb;
        vec3 lo=min(mid,min(min(a,b),min(c,d)));
        vec3 hi=max(mid,max(max(a,b),max(c,d)));
        vec3 diff=mid-(a+b+c+d)*.25;
        vec3 gain=vec3(.41)*(1.-smoothstep(vec3(.15),vec3(.57),hi-lo));
        vec3 aa=ApplyFXAA(tDiffuse,resolution.xy,vUv).rgb;
        gl_FragColor=vec4(clamp(aa+diff*gain,lo-.014,hi+.014),1.);
      `,
      )
  }
}
