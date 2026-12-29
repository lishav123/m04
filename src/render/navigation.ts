import * as T from 'three'
import { ring, type Game } from '../game'
import { center, heading, smooth } from '../street'
import { Surface,v } from './geometry'

const gold=0xffae08
const jade=0x31f492
const edge=0x382715

/** A slim dark keyline keeps paint legible through the sun's reflection.
 * All bands of an arrow share a mesh and one transparent pass. */
export class Route {
  root=new T.Group()
  private target=new T.Group()
  private chevrons:T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>[]=[]
  private line=new T.MeshBasicMaterial({transparent:true,opacity:.94,depthWrite:false,side:T.DoubleSide,vertexColors:true,forceSinglePass:true})
  private fill=new T.MeshBasicMaterial({transparent:true,depthWrite:false,opacity:.14})
  constructor(){
    const band=new Surface()
    const circle=(i:number,r:number)=>v(Math.cos(i*Math.PI/48)*r,0,Math.sin(i*Math.PI/48)*r)
    for(let i=0;i<96;i++){
      for(const [l,r,c] of [[.861,.89,edge],[.89,.972,0xffffff],[.972,1,edge]]) {
        band.quad(circle(i,l),circle(i+1,l),circle(i+1,r),circle(i,r),c)
      }
      // Keep the boundary flush with the road. A raised overlay in
      // the same transparent pass creates teeth along the near rim.
      if(i%24<2 || i%24>=22)band.quad(circle(i,.798),circle(i+1,.798),
        circle(i+1,.861),circle(i,.861),0xffffff)
    }
    const outline=band.build(this.target,'Stop marker',this.line)
    const fill=new T.Mesh(new T.CircleGeometry(.865,72),this.fill)
    fill.rotation.x=-Math.PI/2
    outline.renderOrder=3;fill.renderOrder=2
    this.target.add(fill)
    this.target.scale.set(ring.x,1,ring.s)
    this.root.add(this.target)
    const stripe=new Surface()
    for(const side of [-1,1]){
      const bandPoint=(x:number,z:number)=>v(x*side,0,z-.419+x*.675)
      for(const [a,b,c] of [[0,.065,edge],[.065,.421,0xffffff],[.421,.483,edge]]) {
        stripe.quad(bandPoint(0,a),bandPoint(.59,a),bandPoint(.59,b),bandPoint(0,b),c)
      }
      stripe.quad(bandPoint(.59,0),bandPoint(.619,0),bandPoint(.619,.483),bandPoint(.59,.483),edge)
    }
    const first=stripe.build(this.root,'Street arrows',this.line.clone()) as T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>
    for(let i=0;i<6;i++){
      const c=i===0?first:new T.Mesh(first.geometry,this.line.clone())
      c.renderOrder=2
      this.chevrons.push(c)
      this.root.add(c)
    }
  }
  update(g:Game){
    this.root.visible=!g.locked
    if(g.locked)return
    const p=g.target, dir=g.trip.dir
    const color=new T.Color(g.stage==='driving' || g.inside ? jade:gold).multiplyScalar(1.32)
    this.target.position.set(p.x,.027,-p.s)
    this.line.color.copy(color);this.fill.color.copy(color)
    this.fill.opacity=.175+.053*Math.sin(g.elapsed*3.37)
    const forward=(p.s-g.auto.s)*dir
    const advance=((g.auto.s*dir+1)%5+5)%5
    for(const [i,chevron] of this.chevrons.entries()){
      const offset=5.5+i*5-advance
      const s=g.auto.s+offset*dir
      chevron.visible=offset>2.5 && offset<forward-2.93
      if(!chevron.visible)continue
      chevron.position.set(center(s)+g.trip.side*(.49+.61*smooth(1-Math.abs(s-p.s)/18)),.027,-s)
      chevron.rotation.y=-heading(s)+(dir===1?0:Math.PI)
      chevron.material.color.copy(color)
      chevron.material.opacity=.89*smooth((offset-2.5)/2.84)*(1-i*.049)*(.87+.13*Math.cos(i*1.13-g.elapsed*3))
    }
  }
}
