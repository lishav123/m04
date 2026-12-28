import * as THREE from 'three'
import RAPIER from '@dimforge/rapier3d-compat'
import { Game } from './game'
import { CameraRig } from './camera'
import { Input } from './input'
import { step } from './auto'
import { center, footway, heading, obstacles } from './street'

const canvas = document.querySelector<HTMLCanvasElement>('#street')!
const renderer = new THREE.WebGLRenderer({canvas, antialias: true, powerPreference: 'high-performance'})
renderer.toneMapping = THREE.ACESFilmicToneMapping
renderer.toneMappingExposure = 1.05
renderer.outputColorSpace = THREE.SRGBColorSpace
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.PCFSoftShadowMap
renderer.setSize(innerWidth, innerHeight)
window.addEventListener('resize',()=>renderer.setSize(innerWidth,innerHeight))
await RAPIER.init()
const game = new Game()
const rig = new CameraRig()
const input = new Input()
input.onAction = code=>{
  if (code==='KeyC') rig.cockpit = !rig.cockpit
  if (code==='KeyR') game.recover()
}
const scene = new THREE.Scene()
scene.background = new THREE.Color('#ffcb8d')
scene.add(new THREE.HemisphereLight(0xffeed5,0x778899,2.4))
function block(x:number,s:number,w:number,h:number,d:number,color:number){
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color}))
  mesh.position.set(x,h/2,-s)
  scene.add(mesh)
  return mesh
}
block(0,60,30,0.01,144,0x515151)
for(let s=0;s<=120;s+=4)for(const side of [-1,1] as const) {
  block(footway(s,side,1.7),s,1,8,4.04,0x958371).rotation.y=-heading(s)
  block(footway(s,side,0.6),s,1.2,0.11,4.01,0xa09181).rotation.y=-heading(s)
}
for(const p of obstacles) block(p.x,p.s,p.halfX*2,1.9,p.halfS*2,0xc37551)
const player = block(center(6),6,1.3,1.71,2.64,0x147051)
const marker = new THREE.Mesh(new THREE.RingGeometry(1.85,1.97,48),new THREE.MeshBasicMaterial({color:0xffd405}))
marker.rotation.x = -Math.PI/2
scene.add(marker)
document.body.style.cssText='margin:0;overflow:hidden'
const label = document.querySelector<HTMLElement>('#loading')!
label.style.cssText='position:absolute;top:24px;left:24px;color:white;background:#123a;padding:12px;font:20px sans-serif'
let last = performance.now(), bank = 0
renderer.setAnimationLoop(now=>{
  const dt = Math.min(0.15,Math.max(0,(now-last)/1000))
  last=now
  bank += dt
  while(bank>=step) {game.tick(input.read()); bank-=step}
  const a = game.auto
  player.visible = !rig.cockpit
  player.position.set(a.x,0.855,-a.s)
  player.rotation.y=-a.yaw
  marker.position.set(game.target.x,0.03,-game.target.s)
  label.textContent = game.stage+' '+Math.round(game.distance)+' m · ₹'+game.cash+' · '+Math.round(a.speed*3.6)+' km/h'
  rig.update(a,dt)
  renderer.render(scene,rig.camera)
})
