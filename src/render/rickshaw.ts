import * as T from 'three'
import type { Assets } from './assets'
import type { Game } from '../game'
import { wheelPoints, radius } from '../auto'
import { v } from './geometry'
import {steeringPivot} from './driver'

function display(w:number,h:number) {
  const el=document.createElement('canvas')
  el.width=w; el.height=h
  const context=el.getContext('2d')!
  const map=new T.CanvasTexture(el)
  map.colorSpace=T.SRGBColorSpace
  const mat=new T.MeshBasicMaterial({map})
  return {map,context,mat}
}

export class Rickshaw {
  root = new T.Group()
  body = new T.Group()
  private bar = new T.Group()
  private fork = new T.Group()
  private wheels:T.Mesh[]=[]
  private brake!:T.MeshStandardMaterial
  private fare = display(384,192)
  private speed = display(384,384)
  private digits=''
  private kmh=-1

  constructor(assets:Assets) {
    this.root.name='MP04 TA 2847'
    this.body.name='Body'
    this.root.add(this.body)
    this.body.add(this.bar,this.fork)
    const paints = {
      Enamel:assets.material('paint',.414,.442,.425),
      Chrome:assets.material('paint',.317,.95,.38),
      Vinyl:assets.material('paint',.92,.075,.32),
      Canvas:assets.material('weave',.864,0,.52),
      Handlebar:assets.material('paint',.67,.43,.53),
      Glass:new T.MeshStandardMaterial({color:0xadc4bf,transparent:true,opacity:.161,metalness:.473,
        depthWrite:false,roughness:.14,envMapIntensity:1.73,side:T.DoubleSide,forceSinglePass:true}),
      Lettering:new T.MeshStandardMaterial({map:assets.tex('lettering'),alphaTest:.36,roughness:.54}),
      BrakeLens:new T.MeshStandardMaterial({color:0xdf1a0b,metalness:.25,roughness:.27,emissive:0xff1e09}),
      Headlight:new T.MeshStandardMaterial({color:0xffffbb,emissive:0xffc871,emissiveIntensity:2.7,roughness:.15}),
      Wheel:assets.material('paint',.87,.21,.45),
      Fork:assets.material('paint',.53,.51,.48)
    }
    paints.Chrome.envMapIntensity=2.45
    paints.Enamel.envMapIntensity=1.739
    paints.Fork.side=T.DoubleSide
    paints.Canvas.side=T.DoubleSide
    this.brake=paints.BrakeLens
    for(const [name,m] of Object.entries(paints)){
      const part=assets.auto.scene.getObjectByName(name) as T.Mesh
      const mesh=new T.Mesh(part.geometry,m)
      mesh.name=name
      mesh.receiveShadow=true
      mesh.castShadow=['Enamel','Vinyl','Canvas','Wheel'].includes(name)
      if(name==='Handlebar' || name==='Fork'){
        const pivot=name==='Handlebar'?this.bar:this.fork
        pivot.position.set(0,0,name==='Handlebar'?steeringPivot:-.97)
        mesh.position.copy(pivot.position).negate()
        pivot.add(mesh)
      } else if(name==='Wheel'){
        for(const [x,z] of wheelPoints) {
          const wheel=mesh.clone()
          wheel.position.set(x,radius,z)
          this.wheels.push(wheel)
          this.root.add(wheel)
        }
      } else this.body.add(mesh)
    }
    const face=new T.Mesh(new T.PlaneGeometry(.191,.094),this.fare.mat)
    face.position.set(.365,.996,-.574)
    const dial=new T.Mesh(new T.CircleGeometry(.093,48),this.speed.mat)
    dial.position.set(0,.942,-.581)
    dial.quaternion.setFromUnitVectors(v(0,0,1),v(0,.69,.72).normalize())
    this.body.add(face,dial)
  }
  private instruments(g:Game) {
    const amount = g.fare.toFixed(2)
    if(this.digits!==amount) {
      const c=this.fare.context
      c.fillStyle='#081613'; c.fillRect(0,0,384,192)
      c.font='bold 35px sans-serif'
      c.fillStyle='#ebdaa8'
      c.fillText('FARE  ₹',16,44)
      c.fillStyle='#ff773c'
      c.fillText(amount==='0.00'?'FREE':'HIRED',242,44)
      c.font='bold 106px monospace'
      c.fillStyle='#c6ff9e'; c.textAlign='right'
      c.fillText(amount,364,153)
      c.textAlign='left'
      this.fare.map.needsUpdate=true
      this.digits=amount
    }
    const kmh=Math.round(Math.abs(g.auto.speed)*3.6)
    if(kmh!==this.kmh){
      const c=this.speed.context
      c.fillStyle='#131514';c.fillRect(0,0,384,384)
      c.textAlign='center'
      for(let i=0;i<31;i++){
        c.save()
        c.translate(192,192)
        const angle=(i/30-.5)*4.61
        c.rotate(angle)
        c.fillStyle=i>23?'#ff684a':'#e7d8b1'
        c.fillRect(-2,-174,i%5?3:6,i%5?13:27)
        if(i%5===0){
          c.translate(0,-117);c.rotate(-angle)
          c.font='bold 34px sans-serif'
          c.fillText(String(i*2),0,12)
        }
        c.restore()
      }
      c.font='bold 27px sans-serif'
      c.fillStyle='#ffecc2';c.fillText('km/h',192,264)
      c.save();c.translate(192,192);c.rotate((kmh/60-.5)*4.61)
      c.fillStyle='#fe5319';c.fillRect(-4,-153,8,186)
      c.restore()
      c.fillStyle='#ad8d5a';c.beginPath();c.arc(192,192,17,0,Math.PI*2);c.fill()
      this.speed.map.needsUpdate=true
      this.kmh=kmh
    }
  }
  update(game:Game,cockpit:boolean) {
    const a=game.auto
    this.root.position.set(a.x,0,-a.s)
    this.root.rotation.y=-a.yaw
    this.body.rotation.set(a.pitch,0,a.roll)
    this.body.position.y = a.heave+.0013*Math.sin(game.elapsed*32)
    this.bar.rotation.y = this.fork.rotation.y = -a.steer
    this.wheels.forEach((wheel,i)=>{
      wheel.rotation.set(-a.spin,i===0?-a.steer:0,0,'YXZ')
      wheel.position.y = Math.max(.215,a.wheels[i])
    })
    this.brake.emissiveIntensity=a.braking?2.43:.22
    if(cockpit)this.instruments(game)
  }
}
