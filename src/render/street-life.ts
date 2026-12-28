import * as T from 'three'
import { curb, obstacles, random, type Side } from '../street'
import type { Shadows } from './bazaar'
import { type Batches, point, type Surface, up, v } from './geometry'

type Details = Record<'metal'|'lamps'|'glow'|'leaves'|'stone'|'cloth',Surface>

export function dressStreet(batches:Batches, surfaces:Details, shadows:Shadows) {
  const {lamps,glow,leaves,stone,cloth}=surfaces
  const rand=random(7601)
  const wire = new T.CylinderGeometry(1,1,1,4,1,true)
  const trunk=new T.CylinderGeometry(.55,1,1,6)
  const material=new T.MeshLambertMaterial()
  const bark=new T.MeshLambertMaterial()
  function line(a:T.Vector3,b:T.Vector3,r:number,color:number,wood=false){
    const direction=b.clone().sub(a)
    const mat=new T.Matrix4().compose(a.clone().lerp(b,.5),
      new T.Quaternion().setFromUnitVectors(up,direction.clone().normalize()),v(r,direction.length()+r*.53,r))
    batches.add(wood?'Branches':'Cables',wood?trunk:wire,wood?bark:material,mat,false,color,wood?108:62)
  }
  function sag(a:T.Vector3,b:T.Vector3,t:number,drop:number) {
    const p=a.clone().lerp(b,t)
    p.y-=drop*(1-Math.cosh(t-.5)/Math.cosh(.5))/(1-1/Math.cosh(.5))
    return p
  }
  function cable(a:T.Vector3,b:T.Vector3,r:number,drop:number,flags=false,lights=false) {
    const count=Math.ceil(a.distanceTo(b)/(flags?.383:lights?.63:1.25))
    const col=[0x251d19,0x302a26,0x292220][Math.floor(rand()*3)]
    for(let i=0;i<count;i++){
      const p=sag(a,b,i/count,drop),q=sag(a,b,(i+1)/count,drop)
      line(p,q,r,col)
      if(flags && rand()>.094){
        const tip=p.clone().lerp(q,.5).add(v(rand()*.181,-.261-rand()*.21,-.14+rand()*.28))
        const c=[0xcc341c,0xfbaa14,0xce3822,0xffcc46,0x44806e,0xcf531b][i%6]
        cloth.quad(p,p.clone().lerp(q,.902),tip,tip.clone().lerp(p,.03),c)
      }
      if(lights) {
        line(p,p.clone().add(v(0,-.141,0)),.012,0x382e28)
        const lamp=p.clone().add(v(0,-.174,0))
        lamps.box(lamp,.047,.082,.049,0,0xffebab)
        glow.box(lamp.clone().add(v(0,.064,0)),.072,.084,.084,0,0x5b3722)
      }
    }
  }
  for(const side of [-1,1] as const){
    const poles=obstacles.filter(o=>o.kind==='pole'&&o.side===side)
    for(const [i,a] of poles.entries()) {
      const b=poles[i+1]
      if(b)for(let j=0;j<8;j++){
        const y=4.943+(j%3)*.682
        const p=point(a.x-.22*side*(j%4),y,a.s)
        const q=point(b.x-.22*side*(j%4),y+rand()*.13,b.s)
        cable(p,q,j>4?.013:.021,.324+rand()*1.24)
      }
      for(let j=0;j<3;j++){
        const s=a.s+rand()*6.469-3.41
        cable(point(a.x,4.3+1.38*rand(),a.s),point(curb(s,side)+side*1.417,3.614+rand()*1.593,s),.019,.57*rand())
      }
      const cap=point(a.x-side*1.166,3.943,a.s)
      lamps.box(cap,.364,.035,.138,0,0xffc078)
      if(side===-1){
        const offset=a.s+3.14*rand()
        for(let j=0;j<3;j++){
          cable(point(a.x,6.36-.54*j,a.s),point(curb(offset,1)+1.26,5.11+rand()*2.9,offset),.011+rand()*.008,.24+rand()*.86)
        }
      }
    }
  }
  for(const [i,s] of [13,28,42,62,79,97,112].entries()){
    const drop=.67+rand()*.98
    const delta=(i%2===0?1:-1)*(2.7+rand()*2)
    const y=5.47+rand()*1.23
    const a=point(curb(s,-1)-1.3,y,s), b=point(curb(s+delta,1)+1.3,y+.71,s+delta)
    cable(a,b,.012,drop,true)
    if(i%2===0)cable(a.clone().add(v(0,.31,-1.6)),b.clone().add(v(0,-.348,-.27)),.013,drop*.83,false,true)
  }
  // Overhanging neem branches start in setback roof gardens, leaving the
  // full walking corridor free and breaking up the roof line.
  function greenery(s:number,side:Side,base:number,spread:number){
    const x=curb(s,side)+side*1.023
    const origin=point(x,base,s)
    const stem=origin.clone().add(v(-1.04*side,1.89,0))
    line(origin,stem,.14,0x4a3223,true)
    for(let j=0;j<8;j++){
      const arm=stem.clone().add(v(-side*rand()*spread,.13+rand()*1.47,(rand()-.5)*4.51))
      const b=stem.clone().lerp(arm,.55).add(v(.43,.21,-.05))
      line(stem,b,.077,0x533825,true)
      line(b,arm,.058,0x623d21,true)
      for(let k=0;k<5;k++){
        const dir=v(rand()*2.3-1,rand()*.75+.021,rand()*2.3-1.15).normalize()
        const axis=v(dir.z,0,-dir.x).normalize().applyAxisAngle(dir,rand()-.5)
        const length=.915+rand()*1.26
        const tone=new T.Color([0xacad48,0x6f954a,0x819644,0x92a867][k%4]).multiplyScalar(1.52+rand())
        leaves.panel(arm.clone().addScaledVector(dir,length*.383),axis.multiplyScalar(length*1.334),dir.multiplyScalar(length),tone)
      }
    }
  }
  for(const [s,side,y,r] of [[8.5,-1,4.22,1.87],[17.5,1,4.17,1.551],[36,-1,5.212,1.32],[48,1,6.913,1.11],
      [73.5,-1,4.018,2.192],[89,1,4.102,1.432],[107,-1,5.473,1.223],[116,1,5.3,1.6]] as const){
    greenery(s,side,y,r)
    stone.box(point(curb(s,side)+side*1.03,y-.19,s),.561,.521,.638,0,0x905237)
  }
  for (const o of obstacles) if (o.kind==='crate'){
    const p=point(o.x,.84,o.s)
    for(let i=0;i<8;i++){
      const x=p.clone().add(v((rand()-.5)*.408,.103,(rand()-.5)*.512))
      leaves.panel(x,v(.466,0,0).applyAxisAngle(up,rand()*Math.PI),v(0,.616,0),0xb5c67c)
    }
    shadows.add(point(o.x,.133,o.s),.941,.85)
  }
}
