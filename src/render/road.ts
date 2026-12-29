import * as T from 'three'
import { center, width, curb, heading, random, smooth, curbHeight } from '../street'
import type { Assets } from './assets'
import { v, point, Surface, up, matrix, type Batches } from './geometry'

export function buildRoad(root:T.Group, assets:Assets, batches:Batches) {
  // Continuous curved grid. RGB carries dust, oil and patch masks into the
  // standard BRDF so skylight and shadow filtering stay consistent.
  const g = new T.BufferGeometry()
  const positions:number[]=[], uvs:number[]=[], masks:number[]=[], idx:number[]=[]
  const rand=random(1618)
  const holes = [10.1,14.2,16.6,29,35,38,55,62,69,83.1,98.3,107.6].map((s,i)=>({
    s,offset: i===0? 1.77 : (rand()-.5)*4.69, r:0.19+rand()*.38
  }))
  const cols=30
  const samples = []
  for(let s=-4;s<=124;) {
    samples.push(s)
    s+=holes.some(h=>Math.abs(h.s-s)<1.2)?.1875:.81
  }
  for(let i=0;i<samples.length;i++){
    const s=samples[i], x=center(s), half=width(s)
    for(let j=0;j<=cols;j++) {
      const t=j/cols, d=(t*2-1)*(half+.15)
      const edge=half-Math.abs(d)
      const wear=Math.cos((d+Math.sin(s*.39)*.048+Math.sin(s*.86)*.02)*5.3)
      const dust=smooth(1-edge/1.08+rand()*.24)
      const damp=smooth(1-edge/.58+rand()*.26) * (0.6+.4*Math.sin(s*1.3+d))
      let patch=0
      for(const h of holes) {
        const r=Math.hypot((s-h.s)*.8,(d-h.offset)*1.2)/h.r
        if(r<1.3) patch=Math.max(patch,smooth(1.54-r*1.45+rand()*.33))
      }
      const crown=-.014*smooth(1-edge/.63)
      positions.push(x+d,crown-.044*patch,-s)
      uvs.push(t,s/6.25)
      masks.push(dust, Math.min(1,.18+wear*.165+damp*.92+patch*.48),patch)
      const k=i*(cols+1)+j
      if(i&&j)idx.push(k-cols-2,k-cols-1,k,k-cols-2,k,k-1)
    }
  }
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2))
  g.setAttribute('color',new T.Float32BufferAttribute(masks,3))
  g.setIndex(idx);g.computeVertexNormals()
  const road=assets.material('asphalt',1,0,1.05)
  road.customProgramCacheKey=()=>'mp04-asphalt-v2'
  road.onBeforeCompile = shader=>{
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>',`
      float patina = vColor.g;
      diffuseColor.rgb *= mix(vec3(0.641,0.633,0.64),vec3(1.49,1.28,1.07),vColor.r);
      diffuseColor.rgb *= 1.0 - 0.72*patina - vColor.b*0.145;
    `).replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor = clamp(roughnessFactor + 0.164 - patina*0.56,0.32,1.0);
    `)
  }
  const street = new T.Mesh(g,road)
  street.name='Asphalt'; street.receiveShadow=true
  root.add(street)

  const blocks=new Surface(), iron=new Surface(), gutters=new Surface()
  for(const side of [-1,1] as const) {
    for(let i=0;i<128;i++){
      const a=i-4
      const b=a+1
      const at=(s:number,d:number,y:number)=>point(curb(s,side)+side*d,y,s)
      const tint=new T.Color(0xd1c9ba).multiplyScalar(.68+rand()*.45)
      const h=curbHeight-rand()*.001
      const rim=h+rand()*.004
      const cross= (surf:Surface,d1:number,y1:number,d2:number,y2:number,c:T.Color|number,s0=a,s1=b)=>{
        const l=side===1?s0:s1, r=side===1?s1:s0
        const len=Math.hypot(d2-d1,y2-y1)
        const u=d1*.64+i*.137
        surf.quad(at(l,d1,y1),at(l,d2,y2),at(r,d2,y2),at(r,d1,y1),c,[u,l*.64,u+len*.64,r*.64])
      }
      cross(blocks,.01,-.031,.01,rim-.014,0x908475)
      cross(blocks,.01,rim-.014,.024,rim,0xbba790)
      cross(blocks,.024,rim,.176,rim,tint.clone().multiplyScalar(1.14))
      cross(blocks,.176,rim,.187,h,0x675640)
      cross(blocks,.187,h,.96,h,tint)
      cross(blocks,.96,h,1.64,h+.034,tint.clone().multiplyScalar(.72))
      // Narrow recessed-looking joints. A continuous dark bed seals the
      // underside so cracks never leak the background sky.
      cross(blocks,.015,h-.013,1.7,h-.012,0x483c30)
      cross(blocks,.018,rim+.003,.186,rim+.003,0x5a5144,a,a+.011)
      cross(blocks,.184,h+.003,.96,h+.003,0x756453,a,a+.013)
      cross(blocks,.96,h+.003,1.38,h+.025,0x544841,a,a+.013)
      cross(blocks,-.31,-.005,-.253,.007,0x726657)
      cross(blocks,-.253,.007,-.202,.009,0x716650)
      cross(gutters,-.203,.0001,.011,.0001,0x292624)
      if(i%3!==2) {
        for(let k=0;k<15;k++)cross(iron,-.205,.009,.013,.017,0x56483c,a+k/15,a+k/15+.024)
        cross(iron,-.112,.014,-.092,.014,0x685844)
      }
    }
  }
  const concrete=assets.material('concrete',.96,0,.96)
  concrete.side=T.DoubleSide
  blocks.build(root,'Broken kerbs and slabs',concrete)
  const metal=assets.material('paint',.63,.52)
  metal.side=T.DoubleSide
  iron.build(root,'Grates',metal)
  gutters.build(root,'Drains',new T.MeshStandardMaterial({vertexColors:true,metalness:.34,roughness:.15,side:T.DoubleSide}))

  const leaf=new T.OctahedronGeometry(1)
  const paper=new T.PlaneGeometry(1,1).rotateX(-1.571)
  const scrap=new T.MeshLambertMaterial({side:T.DoubleSide})
  for(let i=0;i<1450;i++){
    const s=rand()*120, sign=rand()<.5?1:-1
    const x=curb(s,sign)-sign*(rand()**3*1.66+.28)
    const size=.014+.034*rand(), isPaper=i%11===0
    const mat=matrix(point(x,.005,s),rand()*Math.PI,isPaper?v(size*2,1,size*3):v(size,size*.17,size*.48))
    batches.add(isPaper?'Scraps':'Fallen leaves',isPaper?paper:leaf,scrap,mat,false,
      isPaper?[0xc0a886,0xb18244,0x967455,0xd4c9ab,0x84452e][i%5]:[0x967138,0x5d482b,0x836d40,0x513a28][i%4],27)
  }
  // Old patchy shoulder markings, not a modern lane divider.
  const scuffs=new Surface()
  for(const side of [-1,1] as const) for(let j=0;j<171;j++) {
    const s=rand()*120
    const p=point(curb(s,side)-side*(.38+rand()*.34),.004,s)
    scuffs.panel(p,v(.012+rand()*.016,0,0),v(0,0,-rand()*.231).applyAxisAngle(up,-heading(s)),0x98856b)
  }
  // Non-repeating tar seams break up the tiled aggregate. Two ragged
  // edges around a dark core retain their shape at a glancing angle.
  const repair=random(476)
  function split(x:number,s:number,angle:number,length:number,width:number,branch:boolean){
    const count=Math.ceil(length/.077)
    const sample=(l:number)=>point(x+Math.cos(angle)*l,.0024,s-Math.sin(angle)*l)
    let prev=[-.21,-.11,.11,.21].map(d=>sample(d*width))
    for(let j=1;j<=count;j++){
      angle+=(repair()-.5)*1.07
      x+=Math.sin(angle)*length/count
      s+=Math.cos(angle)*length/count
      if(Math.abs(x-center(s))>2.68)break
      const w=width*(1-j/count)*(.66+.53*repair())
      const next=[-1.5*w,-w*.68,w*.68,w*1.5].map(sample)
      for(let i=0;i<3;i++){
        scuffs.quad(prev[i],prev[i+1],next[i+1],next[i],i===1?0x373135:0x695d55)
      }
      if(branch&&j===Math.floor(count*.4))split(x,s,angle+(repair()>.5?.97:-1.26),length*.46,w*.85,false)
      prev=next
    }
  }
  for(let i=0;i<84;i++) {
    const s=repair()*120
    split(center(s)+(repair()-.5)*5.22,s,repair()*Math.PI*2,.45+repair()*1.52,.008+repair()*.023,true)
  }
  scuffs.build(root,'Road repairs and chalk',new T.MeshLambertMaterial({vertexColors:true}))
}
