import './style.css'
import * as THREE from 'three'
import RAPIER from '@dimforge/rapier3d-compat'
import { Game } from './game'
import { CameraRig } from './camera'
import { Input } from './input'
import { HUD } from './hud'
import { StreetAudio } from './audio'
import { step } from './auto'
import { Assets } from './render/assets'
import { Bazaar } from './render/bazaar'
import { Lighting } from './render/lighting'
import { Rickshaw } from './render/rickshaw'
import { Crowd } from './render/people'
import { Route } from './render/navigation'
import { softwareRenderer } from './render/fast'

async function init(){
  const canvas = document.querySelector<HTMLCanvasElement>('#street')!
  const context=canvas.getContext('webgl2',{antialias:true,powerPreference:'high-performance'})
  const renderer = context ? new THREE.WebGLRenderer({canvas,context, antialias: true, powerPreference: 'high-performance'}) : null
  const scene = new THREE.Scene()
  const rig = new CameraRig()
  const lighting = renderer ? new Lighting(renderer,scene,rig.camera) : null
  const params=new URLSearchParams(location.search)
  const qa=params.has('qa') && import.meta.env.DEV
  const software=renderer && softwareRenderer(renderer)
  let fast=!renderer || software || matchMedia('(pointer:coarse)').matches
  if(params.has('quality'))fast=params.get('quality')==='performance'
  const [assets] = await Promise.all([new Assets().load(),RAPIER.init(),lighting?.environment(),document.fonts.ready])
  // Anisotropic lookups are particularly expensive in software.
  const sampling=[...assets.textures.values()].map(t=>({t,max:t.anisotropy}))
  function filter(){
    if(!software)return
    for(const {t,max} of sampling){
      t.anisotropy=fast?1:max
      t.needsUpdate=true
    }
  }
  filter()
  const game = new Game()
  const bazaar = new Bazaar(assets)
  const player = new Rickshaw(assets)
  const crowd=new Crowd(assets,game,player.body)
  const route=new Route()
  scene.add(bazaar.root,player.root,crowd.root,route.root)
  lighting?.install(assets.lod.scene)
  const cpu=renderer?null:await (await import('./render/cpu')).cpuRenderer(canvas,scene,assets.lod.scene)
  document.body.dataset.renderer=cpu?'cpu':'webgl2'
  const input = new Input()
  const hud = new HUD(input)
  const audio=new StreetAudio()
  let last=performance.now(), bank=0, paused=false
  let driving=false, rest=0, dirty=true
  function resize(){
    const budget=fast?(software||cpu?(driving?218000:852000):1040000):2304000
    const ratio=qa?1:Math.min(devicePixelRatio,1.6,Math.sqrt(budget/(innerWidth*innerHeight)))
    const w=Math.round(innerWidth*ratio),h=Math.round(innerHeight*ratio)
    renderer?.setSize(w,h,false)
    lighting?.resize(w,h)
    cpu?.resize(w,h)
    dirty=true
  }
  resize()
  window.addEventListener('resize',resize)
  function pause(p:boolean) {
    paused=p
    last=performance.now()
    input.clear()
    audio.pause(p)
    hud.pause(p,fast,!game.fuel)
    const reset=document.getElementById('reset') as HTMLButtonElement
    reset.disabled=game.locked
  }
  input.onAction = code=>{
    if(code==='Escape'||code==='KeyP'){pause(!paused);return}
    if(code==='Detail'){
      fast=!fast;filter();resize();pause(true)
      return
    }
    if(code==='KeyR'&&!game.locked) {
      game.recover();rig.update(game.auto,0,true)
      pause(false)
      return
    }
    if(paused)return
    if(code==='KeyM'){
      audio.muted=!audio.muted
      hud.sound(audio.muted)
      audio.pause(false)
    }
    if(code==='KeyC')rig.cockpit=!rig.cockpit
    audio.gesture(code==='KeyH')
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&!qa)pause(true)})
  const draw=(dt:number,low=fast,external=false)=>{
    if(!external)rig.update(game.auto,dt)
    bazaar.update(game,low)
    player.update(game,rig.cockpit)
    crowd.update(game,dt,rig.cockpit,low)
    route.update(game)
    hud.update(game,rig.camera)
    lighting?.render(game,rig.camera,low)
    cpu?.render(game,rig.camera,low)
    dirty=false
  }
  draw(0)
  document.getElementById('loading')!.remove()
  document.body.classList.add('ready')
  if(import.meta.env.DEV && (qa||params.has('profile'))){
    Object.assign(window,{mp:{cpu,crowd,game,rig,bazaar,lighting,player,renderer,scene,draw,hud,audio,route,input}})
    if(qa)return
  }
  // Do not queue a train of stale game frames on a software GPU. Keep polling
  // input and stepping physics while the last frame finishes.
  const gl=context
  let fence:WebGLSync|null=gl&&software&&fast?gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0):null
  let sinceDraw=0
  last=performance.now()
  function frame(now:number){
    if(!renderer)requestAnimationFrame(frame)
    if(paused){ if(dirty)draw(0);return }
    const dt=Math.min(software?.34:.20,Math.max(0,(now-last)/1000))
    last=now
    bank+=dt
    sinceDraw+=dt
    const control=input.read()
    if(fast&&(software||cpu)){
      rest=game.locked||Math.abs(game.auto.speed)>.1||control.drive!==0?0:rest+dt
      if(driving!==(rest<1.5 && (driving||control.drive!==0||game.locked))){
        driving=!driving;resize()
      }
    }
    while(bank>=step) {game.tick(control);bank-=step}
    if(fence&&gl){
      const state=gl.clientWaitSync(fence,0,0)
      if(state===gl.TIMEOUT_EXPIRED)return
      gl.deleteSync(fence);fence=null
    }
    draw(sinceDraw)
    sinceDraw=0
    audio.update(game,control.drive!==0,input.down('KeyH'))
    if(fast&&software&&gl)fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
  }
  if(renderer)renderer.setAnimationLoop(frame)
  else requestAnimationFrame(frame)
}
init().catch(error=>{
  console.error(error)
  const el=document.getElementById('loading')
  if(el)el.textContent = 'Could not load the bazaar. Check WebGL2 and reload.'
})
