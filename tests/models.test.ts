import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS, KHRDracoMeshCompression } from '@gltf-transform/extensions'
// @ts-expect-error draco3dgltf does not publish declarations
import draco from 'draco3dgltf'
import { stride } from '../src/pedestrians'

async function load(name:string) {
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
    'draco3d.decoder':await draco.createDecoderModule(),
  })
  const doc=await io.read('public/assets/'+name+'.glb')
  const ext=doc.getRoot().listExtensionsRequired().find(e=>e instanceof KHRDracoMeshCompression)
  assert.ok(ext,'Expected Draco compression')
  ext.dispose()
  const bytes = await io.writeBinary(doc)
  return new GLTFLoader().parseAsync(bytes.slice().buffer,'')
}

test('Draco auto has three axes of plausible size, the moving parts and a real windscreen',async()=>{
  const {scene}=await load('auto')
  for(const name of ['Handlebar','Wheel','Fork','Glass','Lettering','BrakeLens']) assert.ok(scene.getObjectByName(name))
  const envelope = new THREE.Box3().setFromObject(scene.getObjectByName('Enamel')!)
  const size = envelope.getSize(new THREE.Vector3())
  assert.ok(Math.abs(size.x-1.30)<.1 && Math.abs(size.z-2.64)<.11)
  assert.ok(Math.abs(new THREE.Box3().setFromObject(scene).max.y-1.71)<.02)
})

test('baked animation, weighted wardrobe and contact foot drift in decoded GLB',async()=>{
  const {scene,animations} = await load('npc_rigged')
  assert.deepEqual(animations.map(a=>a.name).sort(),['Idle','Walk','Wave'])
  const mixer=new THREE.AnimationMixer(scene)
  const shoes=scene.getObjectByName('Shoes') as THREE.SkinnedMesh
  const feet = ['FootL','FootR'].map(k=>scene.getObjectByName(k)!)
  const hand=scene.getObjectByName('HandR')!
  const bones=shoes.skeleton.bones
  assert.equal(bones.length,15)
  let vertices=0
  scene.traverse(m=>{
    if(!(m instanceof THREE.SkinnedMesh)) return
    const w=m.geometry.attributes.skinWeight
    for(let i=0;i<w.count;i++) {
      const sum=w.getX(i)+w.getY(i)+w.getZ(i)+w.getW(i)
      assert.ok(Math.abs(sum-1)<.001)
      vertices++
    }
  })
  assert.ok(vertices>1000)
  let drift=0, lowest=1, highest=-1, raised=0
  for(const clip of animations) {
    console.log(clip.name,clip.duration,clip.tracks.find(t=>t.name==="ThighL.quaternion")?.times.length)
    const action=mixer.clipAction(clip).reset().play()
    const last=[0,0]
    const frames=120
    for(let i=0;i<frames;i++) {
      const t=i/frames
      action.time=t*clip.duration
      mixer.update(0)
      scene.updateMatrixWorld(true)
      if(clip.name==='Wave') raised=Math.max(raised,hand.getWorldPosition(new THREE.Vector3()).y)
      if(clip.name!=='Walk') continue
      for (const [index,foot] of feet.entries()) {
        const ankle=foot.getWorldPosition(new THREE.Vector3())
        const z=ankle.z+stride*t
        const phase = (t+index*.5)%1
        if(phase>0 && phase<=.5 && i>0) drift=Math.max(drift,Math.abs(last[index]-z))
        last[index]=z
      }
      const out=new THREE.Vector3()
      let sole=Infinity
      for(let j=0;j<shoes.geometry.attributes.position.count;j++) {
        shoes.getVertexPosition(j,out)
        sole=Math.min(sole,out.y)
      }
      lowest=Math.min(lowest,sole); highest=Math.max(highest,sole)
    }
    action.stop()
  }
  console.log({vertices,drift,lowest,highest,raised})
  assert.ok(raised>1.50)
  assert.ok(drift<.002)
  assert.ok(lowest>-.004 && highest<.004)
})
