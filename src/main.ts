import * as THREE from 'three'
import RAPIER from '@dimforge/rapier3d-compat'
import { Game } from './game'
import { CameraRig } from './camera'
import { Input } from './input'
import { step } from './auto'
import { Assets } from './render/assets'
import { Bazaar } from './render/bazaar'
import { Lighting } from './render/lighting'
import { Rickshaw } from './render/rickshaw'

async function init(){
  const canvas = document.querySelector<HTMLCanvasElement>('#street')!
  const renderer = new THREE.WebGLRenderer({canvas, antialias: true, powerPreference: 'high-performance'})
  const scene = new THREE.Scene()
  const rig = new CameraRig()
  const lighting = new Lighting(renderer,scene,rig.camera)
  const [assets] = await Promise.all([new Assets().load(),RAPIER.init(),lighting.environment()])
  const game = new Game()
  const bazaar = new Bazaar(assets)
  const player = new Rickshaw(assets)
  scene.add(bazaar.root,player.root)
  lighting.install(assets.lod.scene)
  function resize(){
    renderer.setSize(innerWidth,innerHeight)
    lighting.resize(innerWidth,innerHeight)
  }
  resize()
  window.addEventListener('resize',resize)
  const input = new Input()
  input.onAction = code=>{
    if (code==='KeyC') rig.cockpit = !rig.cockpit
    if (code==='KeyR') game.recover()
  }
  document.body.style.cssText='margin:0;overflow:hidden'
  document.getElementById('loading')!.remove()
  let last=performance.now(), bank=0
  const qa=new URLSearchParams(location.search).has('qa')
  const draw= (dt:number,low=false)=>{
    while(bank>=step){ game.tick(input.read());bank-=step }
    rig.update(game.auto,dt)
    bazaar.update(game,low)
    player.update(game,rig.cockpit)
    lighting.render(game,rig.camera,low)
  }
  if(qa){
    Object.assign(window,{mp:{game,rig,bazaar,lighting,player,renderer,scene,draw}})
    draw(0,true)
  }else renderer.setAnimationLoop(now=>{
    const dt=Math.min(.16,Math.max(0,(now-last)/1000))
    last=now
    bank+=dt
    draw(dt)
  })
}
init().catch(error=>{
  console.error(error)
  document.getElementById('loading')!.textContent = 'Could not load the bazaar. Check WebGL2 and reload.'
})
