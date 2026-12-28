import * as T from 'three'
import type { Game } from '../game'

// AssemblyScript bridge. The CPU path is loaded only if the browser cannot
// create a WebGL2 context. It consumes the actual animated Three scene graph.
interface Raster {
  memory:WebAssembly.Memory
  configure(w:number,h:number,frame:number,z:number,shadow:number,scratch:number,matrices:number):void
  clear(s:number,x:number,y:number,z:number):void
  mainPass():void
  sky(x:number,y:number,horizon:number,intensity:number):void
  mesh(...args:number[]):void
  count():number
}
type TextureBuffer = {addr:number;width:number;height:number;levels:number;version:number}
type Buffer = {addr:number;size:number;index:number;count:number}
type Lit = T.MeshStandardMaterial|T.MeshBasicMaterial|T.MeshLambertMaterial
const noMap={addr:0,width:0,height:0,levels:0,version:0}
const vec = new T.Vector3()
const white=new T.Color()
const mvp=new T.Matrix4()
const model=new T.Matrix4()
const tint=new T.Color()
const matrixAddress=65536
const frame=matrixAddress+4096
const frameBytes=2500000*4
const z=frame+frameBytes
const shadow=z+frameBytes
const scratch=shadow+1024*1024*4
const capacity=65536
const base=scratch+capacity*64
const bytes=128*1024*1024

export async function cpuRenderer(canvas:HTMLCanvasElement,scene:T.Scene,models:T.Group) {
  const url=import.meta.env.BASE_URL+'assets/raster.wasm'
  const result=await WebAssembly.instantiate(await (await fetch(url)).arrayBuffer())
  return new CPUView(result.instance.exports as unknown as Raster,canvas,scene,models)
}

class CPUView {
  private buffers=new WeakMap<T.BufferGeometry,Buffer>()
  private textures=new WeakMap<T.Texture,TextureBuffer>()
  private variants=new Map<string,T.BufferGeometry>()
  private ctx:CanvasRenderingContext2D
  private image!:ImageData
  private offscreen=document.createElement('canvas').getContext('2d',{willReadFrequently:true})!
  private next=base
  private transforms:Float32Array
  private view=new T.Frustum()
  private light=false
  private cheap=false
  info={render:{calls:0,triangles:0,frame:0}}
  constructor(private wasm:Raster,canvas:HTMLCanvasElement,private scene:T.Scene,models:T.Group) {
    this.ctx=canvas.getContext('2d',{alpha:false})!
    wasm.memory.grow((bytes-wasm.memory.buffer.byteLength)/65536)
    this.transforms=new Float32Array(wasm.memory.buffer,matrixAddress,1024)
    models.traverse(o=>{if(o instanceof T.Mesh)this.variants.set(o.name,o.geometry)})
  }
  private allocate(n:number) {
    const ptr=this.next
    this.next+=n
    if(this.next>bytes)throw new Error('CPU scene exhausted the geometry arena')
    return ptr
  }
  resize(w:number,h:number) {
    if(w*h*4>frameBytes)throw new Error('CPU render target too large')
    this.ctx.canvas.width=w;this.ctx.canvas.height=h
    const data=new Uint8ClampedArray(this.wasm.memory.buffer as ArrayBuffer,frame,w*h*4)
    this.image=new ImageData(data,w,h)
    this.wasm.configure(w,h,frame,z,shadow,scratch,matrixAddress)
  }
  private texture(map:T.Texture) {
    const prior=this.textures.get(map)
    if(prior&&prior.version===map.version)return prior
    const ctx=this.offscreen
    const w=T.MathUtils.ceilPowerOfTwo(map.image.width),h=T.MathUtils.ceilPowerOfTwo(map.image.height)
    const levels=Math.min(Math.log2(Math.min(w,h)),5)
    const addr=prior?.addr??this.allocate(Math.ceil(w*h*4/3)*4)
    let ptr=addr
    ctx.canvas.width=w;ctx.canvas.height=h
    if(map.flipY){ctx.translate(0,h);ctx.scale(1,-1)}
    ctx.drawImage(map.image,0,0,w,h)
    ctx.resetTransform()
    for(let lod=0;lod<=levels;lod++){
      const a=w>>lod,b=h>>lod
      if(lod>0) {
        ctx.globalCompositeOperation='copy'
        ctx.drawImage(ctx.canvas,0,0,a*2,b*2,0,0,a,b)
      }
      const src=ctx.getImageData(0,0,a,b)
      new Uint8Array(this.wasm.memory.buffer,ptr,a*b*4).set(src.data)
      ptr+=a*b*4
    }
    const tex={addr,width:w,height:h,levels,version:map.version}
    this.textures.set(map,tex)
    return tex
  }
  private geometry(g:T.BufferGeometry,road:boolean){
    const existing=this.buffers.get(g)
    if(existing)return existing
    const {position,normal,color,uv,skinIndex,skinWeight}=g.attributes
    const size=position.count,count=g.index?.count??size
    if(size+6>capacity)throw new Error('Oversized vertex stream')
    const stride=skinWeight?19:11
    const addr=this.allocate(size*stride*4),index=this.allocate(count*4)
    const target=new Float32Array(this.wasm.memory.buffer,addr,size*stride)
    const indices=new Uint32Array(this.wasm.memory.buffer,index,count)
    if(g.index)indices.set(g.index.array)
    else for(let i=0;i<count;i++)indices[i]=i
    for(let i=0;i<size;i++) {
      const k=i*stride
      target[k]=position.getX(i);target[k+1]=position.getY(i);target[k+2]=position.getZ(i)
      target[k+3]=normal.getX(i);target[k+4]=normal.getY(i);target[k+5]=normal.getZ(i)
      target[k+6]=uv?.getX(i)??0;target[k+7]=uv?.getY(i)??0
      for(let j=0;j<3;j++){
        const ch=color?.getComponent(i,j)??1
        target[k+8+j]=road?ch:Math.sqrt(ch)
      }
      if(skinWeight)for(let j=0;j<4;j++){
        target[k+11+j]=skinIndex.getComponent(i,j)
        target[k+15+j]=skinWeight.getComponent(i,j)
      }
    }
    const buffer={addr,size,index,count}
    this.buffers.set(g,buffer)
    return buffer
  }
  private submit(obj:T.Mesh){
    const mat=obj.material as Lit
    if(!mat.visible)return
    const road=obj.name==='Asphalt'
    const source=this.cheap?this.variants.get(obj.name)??obj.geometry:obj.geometry
    const buf=this.geometry(source,road)
    const tex=mat.map&&!this.light?this.texture(mat.map):noMap
    let flags=mat.side===T.DoubleSide?1:0
    if(obj instanceof T.SkinnedMesh) {
      obj.skeleton.update()
      this.transforms.set(obj.skeleton.boneMatrices!,32)
      flags|=2
    }
    const material=mat instanceof T.MeshBasicMaterial?2:road?1:0
    const count=obj instanceof T.InstancedMesh?obj.count:1
    for(let i=0;i<count;i++){
      if(obj instanceof T.InstancedMesh) {
        obj.getMatrixAt(i,model)
        model.premultiply(obj.matrixWorld)
        if(obj.instanceColor)obj.getColorAt(i,tint)
        else tint.copy(white)
      }else{
        tint.copy(white)
        model.copy(obj.matrixWorld)
      }
      tint.multiply(mat.color)
      if(mat instanceof T.MeshStandardMaterial)tint.add(mat.emissive.clone().multiplyScalar(mat.emissiveIntensity))
      this.transforms.set(model.elements,16)
      this.wasm.mesh(buf.addr,buf.size,buf.index,buf.count,tex.addr,tex.width,tex.height,tex.levels,
        material,flags,Math.sqrt(tint.r),Math.sqrt(tint.g),Math.sqrt(tint.b),mat.opacity,mat.alphaTest*255,
        mat instanceof T.MeshStandardMaterial?mat.metalness:0)
    }
    this.info.render.calls++
    this.info.render.triangles+=count*buf.count/3
  }
  render(game:Game,camera:T.PerspectiveCamera,fast:boolean) {
    const {wasm,scene}=this,w=this.image.width,h=this.image.height
    this.cheap=fast
    this.info.render.frame++
    this.info.render.calls=this.info.render.triangles=0
    scene.updateMatrixWorld()
    camera.updateMatrixWorld()
    mvp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    this.view.setFromProjectionMatrix(mvp)
    this.transforms.set(mvp.elements)
    const p=camera.position
    wasm.clear(game.auto.s,p.x,p.y,p.z)
    const opaque:T.Mesh[]=[],transparent:T.Mesh[]=[]
    this.light=true
    scene.traverseVisible(o=>{
      if(!(o instanceof T.Mesh) || !o.material.visible)return
      if(o.castShadow&&o.name!=='Foliage')this.submit(o)
      if(o.frustumCulled&&!this.view.intersectsObject(o))return
      ;(o.material.transparent?transparent:opaque).push(o)
    })
    wasm.mainPass();this.light=false
    for(const o of opaque)this.submit(o)
    transparent.sort((a,b)=>a.renderOrder-b.renderOrder)
    for(const o of transparent)this.submit(o)
    const direction=camera.getWorldDirection(vec)
    const intensity=Math.max(0,-direction.z)
    const horizon=(1-vec.set(0,0,-1).applyQuaternion(camera.quaternion.clone().invert()).y*camera.projectionMatrix.elements[5])*h*.5
    const sun=vec.set(.216,.334,-1).add(camera.position).project(camera)
    wasm.sky((sun.x+1)*w*.5,(1-sun.y)*h*.5,horizon,intensity)
    this.ctx.putImageData(this.image,0,0)
  }
}
