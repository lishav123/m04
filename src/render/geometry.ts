import * as T from 'three'

export const up = new T.Vector3(0,1,0)
export const v = (x:number,y:number,z:number) => new T.Vector3(x,y,z)
export const rotation = (theta:number) => new T.Quaternion().setFromAxisAngle(up,theta)
export const point = (x:number,y:number,s:number) => v(x,y,-s)
export const matrix = (p:T.Vector3,theta=0,scale=v(1,1,1)) => new T.Matrix4().compose(p,rotation(theta),scale)
const one = new T.Color(0xffffff)
type Tint = T.Color | string | number

/** Group small, immovable pieces by material. Keep a UV rectangle per quad. */
export class Surface {
  private pos:number[]=[]
  private uv:number[]=[]
  private col:number[]=[]
  private idx:number[]=[]
  quad(a:T.Vector3,b:T.Vector3,c:T.Vector3,d:T.Vector3,tint:Tint=one,uv=[0,0,1,1],top?:T.Color) {
    const i = this.pos.length/3, [l,f,r,t]=uv
    const color = tint instanceof T.Color ? tint : new T.Color(tint)
    const other = top || color
    this.idx.push(i,i+1,i+2,i,i+2,i+3)
    this.pos.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z,d.x,d.y,d.z)
    this.uv.push(l,f,r,f,r,t,l,t)
    this.col.push(color.r,color.g,color.b,color.r,color.g,color.b,other.r,other.g,other.b,other.r,other.g,other.b)
  }
  panel(p:T.Vector3,across:T.Vector3,vertical:T.Vector3,color:Tint=one,uv?:number[],top?:T.Color){
    const a=p.clone().addScaledVector(across,-0.5).addScaledVector(vertical,-0.5)
    const b=a.clone().add(across)
    this.quad(a,b,b.clone().add(vertical),a.clone().add(vertical),color,uv,top)
  }
  box(p:T.Vector3,w:number,h:number,d:number,theta:number,tint:Tint,scale=0.5) {
    const x=v(w,0,0).applyAxisAngle(up,theta),z=v(0,0,d).applyAxisAngle(up,theta), y=v(0,h,0)
    const c=tint instanceof T.Color?tint:new T.Color(tint)
    const side=c.clone().multiplyScalar(0.78)
    this.panel(p.clone().addScaledVector(z,.5),x,y,c,[0,0,w*scale,h*scale])
    this.panel(p.clone().addScaledVector(z,-.5),x.clone().negate(),y,c,[0,0,w*scale,h*scale])
    this.panel(p.clone().addScaledVector(x,-.5),z,y,side,[0,0,d*scale,h*scale])
    this.panel(p.clone().addScaledVector(x,.5),z.clone().negate(),y,side,[0,0,d*scale,h*scale])
    this.panel(p.clone().addScaledVector(y,.5),x,z.clone().negate(),c,[0,0,w*scale,d*scale])
    this.panel(p.clone().addScaledVector(y,-.5),x,z,c.clone().multiplyScalar(.48),[0,0,w*scale,d*scale])
  }
  build(parent:T.Object3D, name:string,material:T.Material,cast=false,receive=true) {
    const g = new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3))
    g.setAttribute('color',new T.Float32BufferAttribute(this.col,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
    g.setIndex(this.idx)
    g.computeVertexNormals()
    const mesh=new T.Mesh(g,material)
    mesh.name=name
    mesh.castShadow=cast; mesh.receiveShadow=receive
    parent.add(mesh)
    return mesh
  }
}

/** Compact instance matrices to the current view. Keep offscreen casters
 * near the car in the 45 m shadow window, even when behind the viewer. */
export class Batches {
  private groups=new Map<string,{
    mesh:T.InstancedMesh, items:{s:number;matrix:T.Matrix4;color:T.Color}[],near:number,far:number
  }>()
  constructor(private parent:T.Object3D) {}
  add(name:string,g:T.BufferGeometry,m:T.Material,mat:T.Matrix4,cast:boolean,tint:Tint=one,far=200,near=0) {
    let group=this.groups.get(name)
    if(!group) {
      const mesh=new T.InstancedMesh(g,m,1)
      mesh.name=name
      mesh.castShadow=cast;mesh.receiveShadow=true
      mesh.frustumCulled=false
      this.parent.add(mesh)
      group={mesh,items:[],near,far}
      this.groups.set(name,group)
    }
    group.items.push({matrix:mat,s:-mat.elements[14],color:new T.Color(tint)})
  }
  finish() {
    for(const {mesh,items} of this.groups.values()){
      mesh.instanceMatrix=new T.InstancedBufferAttribute(new Float32Array(items.length*16),16).setUsage(T.DynamicDrawUsage)
      mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(items.length*3),3).setUsage(T.DynamicDrawUsage)
    }
  }
  update(s:number,dir:number,fast:boolean) {
    for(const {mesh,items,near,far} of this.groups.values()) {
      let i=0
      for(const item of items) {
        const dist=item.s-s
        if(Math.abs(dist)>(fast && far<120 ? far*.64 : far) || Math.abs(dist)<near || dist*dir < (mesh.castShadow && !fast ? -23 : -9))continue
        mesh.setMatrixAt(i,item.matrix)
        mesh.setColorAt(i++,item.color)
      }
      mesh.count=i
      mesh.visible=i>0
      mesh.instanceMatrix.needsUpdate=true
      mesh.instanceColor!.needsUpdate=true
    }
  }
}
