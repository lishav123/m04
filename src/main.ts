import * as THREE from 'three'
import RAPIER from '@dimforge/rapier3d-compat'

const canvas = document.querySelector<HTMLCanvasElement>('#street')!
const renderer = new THREE.WebGLRenderer({canvas, antialias: true, powerPreference: 'high-performance'})
renderer.toneMapping = THREE.ACESFilmicToneMapping
renderer.toneMappingExposure = 1.05
renderer.outputColorSpace = THREE.SRGBColorSpace
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.PCFSoftShadowMap
renderer.setSize(innerWidth, innerHeight)
await RAPIER.init()
const world = new RAPIER.World({x: 0, y: -9.81, z: 0})
world.step()
const scene = new THREE.Scene()
scene.background = new THREE.Color('#ffcb8d')
renderer.render(scene, new THREE.PerspectiveCamera())
document.querySelector('#loading')!.remove()
