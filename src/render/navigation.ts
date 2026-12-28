import * as T from 'three'
import { ring, type Game } from '../game'
import { center, heading, smooth } from '../street'
import { Surface,v } from './geometry'

const gold=0xffbc22
const jade=0x47f39d

export class Route {
  root=new T.Group()
  private target=new T.Group()
  private chevrons:T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>[]=[]
  private line=new T.MeshBasicMaterial({transparent:true,opacity:.94,depthWrite:false,side:T.DoubleSide})
  private fill=new T.MeshBasicMaterial({transparent:true,depthWrite:false,opacity:.14})
  constructor(){
    const outline=new T.Mesh(new T.RingGeometry(.944,1,72),this.line)
    const fill=new T.Mesh(new T.CircleGeometry(1,72),this.fill)
    outline.rotation.x=fill.rotation.x=-Math.PI/2
    outline.renderOrder=3;fill.renderOrder=2
    this.target.add(outline,fill)
    this.target.scale.set(ring.x,1,ring.s)
    this.root.add(this.target)
    const stripe=new Surface()
    for(const side of [-1,1])stripe.quad(v(0,0,-.33),v(.53*side,0,.011),v(.53*side,0,.286),v(0,0,-.051))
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
    const color=new T.Color(g.stage==='driving' || g.inside ? jade:gold).multiplyScalar(1.63)
    this.target.position.set(p.x,.027,-p.s)
    this.line.color.copy(color);this.fill.color.copy(color)
    this.fill.opacity=.105+.043*Math.sin(g.elapsed*3.37)
    const forward=(p.s-g.auto.s)*dir
    const advance=(g.auto.s*dir+1)%5
    for(const [i,chevron] of this.chevrons.entries()){
      const offset=5.5+i*5-advance
      const s=g.auto.s+offset*dir
      chevron.visible=offset>2.5 && offset<forward-2.55
      if(!chevron.visible)continue
      chevron.position.set(center(s)+g.trip.side*(.49+.61*smooth(1-Math.abs(s-p.s)/18)),.027,-s)
      chevron.rotation.y=-heading(s)+(dir===1?0:Math.PI)
      chevron.material.color.copy(color)
      chevron.material.opacity=.63*smooth((offset-2.5)/3.5)*(1-i*.074)*(.84+.16*Math.cos(i*1.13-g.elapsed*3))
    }
  }
}
