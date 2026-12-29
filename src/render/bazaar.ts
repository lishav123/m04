import * as T from 'three'
import { center, curb, curbHeight, heading, obstacles, random, type Side } from '../street'
import type { Game } from '../game'
import {wheelPoints} from '../auto'
import type { Assets } from './assets'
import { Batches, matrix, point, Surface, up, v } from './geometry'
import { buildRoad } from './road'
import { dressStreet } from './street-life'

const six = [0,1,2,3,4,5]
const fronts = [[4,1,0,3,5,4,2,1,4,3,5,2,1,0,4,3,2,5,0,1],[2,0,4,1,3,2,0,5,2,1,0,4,5,3,1,0,3,2,1,4]]
const height = [9.76,6.72,9.75,6.71,6.7,9.78]
const wallColors=[0xe6aa63,0x72a596,0xe8cfa4,0xbe774f,0xd7bf98,0x849da2]
const canopyColors=[0xad2918,0x12635b,0xa53521,0x226390,0xe19020,0xd23924,0x3f725e]
const neutral = new T.Color(0xffffff)

function tile(index:number,cols:number,rows:number,padding=.003) {
  const x=index%cols,y=Math.floor(index/cols)
  return [x/cols+padding,1-(y+1)/rows+padding,(x+1)/cols-padding,1-y/rows-padding]
}

/** One material and atlas for all oval contact decals. */
export class Shadows {
  private mesh:T.InstancedMesh
  private base=0
  private total=0
  private shape = new T.PlaneGeometry(1,1).rotateX(-Math.PI/2)
  constructor(root:T.Group,assets:Assets) {
    const mat=new T.MeshBasicMaterial({map:assets.tex('contact'),transparent:true,depthWrite:false,opacity:.89,
      polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
    this.mesh=new T.InstancedMesh(this.shape,mat,512)
    this.mesh.name='Contact occlusion';this.mesh.frustumCulled=false
    this.mesh.renderOrder=1
    root.add(this.mesh)
  }
  add(p:T.Vector3,w:number,d:number,yaw=0) {
    this.mesh.setMatrixAt(this.total++,matrix(p,yaw,v(w,1,d)))
  }
  seal(){this.base=this.total}
  update(g:Game){
    this.total=this.base
    const a=g.auto
    this.add(point(a.x,.014,a.s),2.58,4.575,-a.yaw)
    this.add(point(a.x,.015,a.s),2.37,4.069,-a.yaw)
    for(const [x,z] of wheelPoints) {
      const p=v(x,.019,z).applyAxisAngle(up,-a.yaw).add(point(a.x,0,a.s))
      this.add(p,.68,1.04,-a.yaw)
      this.add(p,.41,.635,-a.yaw)
    }
    for(const p of [...g.people,g.rider]) if(p.seated<.7) {
      this.add(point(p.x,p.y+.01,p.s),.97,1.15,-p.yaw)
      this.add(point(p.x,p.y+.012,p.s),.52,.86,-p.yaw)
    }
    this.mesh.count=this.total
    this.mesh.instanceMatrix.needsUpdate=true
  }
}

export class Bazaar {
  root = new T.Group()
  batches = new Batches(this.root)
  shadows:Shadows
  private surfaces = {
    signs:[new Surface(),new Surface(),new Surface()], shelves:new Surface(),
    posters:new Surface(), market:new Surface(), steam:new Surface(), brick:new Surface(), stone:new Surface(), metal:new Surface(),
    cloth:new Surface(), lamps:new Surface(), glow:new Surface(), leaves:new Surface(),
  }
  private steam!:T.Mesh
  private plumes!:Float32Array
  private palette = new Map<string,T.Material>()
  private rand = random(2718)
  private nextBlade = 36
  constructor(private assets:Assets) {
    this.root.name='Bazaar'
    this.shadows = new Shadows(this.root,assets)
    buildRoad(this.root,assets,this.batches)
    for(const side of [-1,1] as const) for(let i=0;i<20;i++)this.shop(side,i)
    this.props()
    this.horizon()
    dressStreet(this.batches,this.surfaces,this.shadows)
    this.finish()
  }
  private model(name:string,p:T.Vector3,yaw:number,scale:T.Vector3,tint:T.Color|number=neutral,far=65,cast=true) {
    const mesh=this.assets.bazaar.scene.getObjectByName(name) as T.Mesh
    let m=this.palette.get(name)
    if(!m){
      if(name.startsWith('Facade')||name==='Minaret'||name==='Dome')
        m=this.assets.material('plaster',.9,0,.66)
      else m=this.assets.material('paint',.93,name==='Grille'?.39:.12,.72)
      this.palette.set(name,m)
    }
    this.batches.add(name,mesh.geometry,m,matrix(p,yaw,scale),cast,tint,far)
  }
  private sign(index:number,p:T.Vector3,along:T.Vector3,height:number) {
    this.surfaces.signs[Math.floor(index/16)].panel(p,along,v(0,height,0),neutral,tile(index%16,2,8))
  }
  private shop(side:Side,i:number) {
    const {shelves,posters,market,brick,stone,metal,cloth,lamps,leaves}=this.surfaces
    const rand=this.rand
    const shop=i+(side===1?20:0),k=fronts[side===1?1:0][i]
    const s=3+i*6
    const front=(d:number)=>curb(d,side)+side*1.49
    const a=front(s-3),b=front(s+3)
    const yaw=-side*Math.PI/2-Math.atan2(b-a,6)
    const f=Math.hypot(6,b-a)/6*1.008
    const h=1+rand()*.077
    const origin=point((a+b)/2,curbHeight,s)
    const along=v(1,0,0).applyAxisAngle(up,yaw)
    const out=v(0,0,1).applyAxisAngle(up,yaw)
    const at=(x:number,y:number,z:number)=>origin.clone().addScaledVector(along,x*f).addScaledVector(out,z).addScaledVector(up,y*h)
    const tint=new T.Color().setHSL(rand()*.16,.16+rand()*.22,.81+rand()*.17)
    if(i%6===4)tint.setRGB(.79,.91,.92)
    this.model('Facade'+k,origin,yaw,v(f,h,1),tint,40)
    this.shadows.add(at(0,.009,.21),7.91,1.49,yaw)
    this.shadows.add(at(0,.011,.28),8.7,.75,yaw)
    // LOD shell lies just behind the shop. It closes sight lines through
    // party walls and supplies a low frequency silhouette in the haze.
    const H=height[k]
    stone.box(at(0,H/2,-2.68),6.09*f,H*h,2.52,yaw,wallColors[k],.26)
    stone.box(at(0,3.51,-.65),6.04*f,.16,1.6,yaw,0xc2a377)
    for(let floor=0;floor<(H>8?2:1);floor++)for(let j=-1;j<=1;j++)
      stone.panel(at(j*1.91,5.09+floor*3.05,-1.37),along.clone().multiplyScalar(1.15),v(0,1.78,0),0x423635)
    this.sign(shop,at(0,2.973,.261),along.clone().multiplyScalar(5.717*f),.898*h)
    shelves.panel(at(0,1.237,-1.177),along.clone().multiplyScalar(4.81*f),v(0,2.32*h,0),neutral,tile(shop%8,2,4))
    lamps.panel(at(.05,2.293,-.236),along.clone().multiplyScalar(1.313*f),v(0,.038,0),0xffd68e)
    // A little projecting enamel sign, perpendicular to the main fascia.
    if(i%3!==(side===1?2:0)) {
      const bx=(i%2===0?1:-1)*2.59
      const wide=.711+rand()*.27
      metal.box(at(bx,3.54,.793),.045,.068,1.658,yaw,0x392821)
      metal.box(at(bx,2.989,1.01),.091,.861,wide+.039,yaw,0x4c3020)
      const rect=tile(this.nextBlade++,8,8)
      for(const sign of [-1,1]){
        const p=at(bx+sign*.056,2.989,1.01)
        this.surfaces.signs[2].panel(p,out.clone().multiplyScalar(-sign*wide),v(0,.83,0),neutral,rect)
      }
    }
    if([2,10,16,25,31,36].includes(shop)){
      // Different fabric, folds and hems on each shop's sari rail.
      const variations=random(987+shop)
      const length=k===3?.35:1.48
      const origin=2.29
      const anchor=.143
      metal.box(at(.04,origin,anchor),4.36,.037,.037,yaw,0x695441)
      for(let n=0;n<6;n++){
        const x=-2.14+n*.699
        const index=(n+i)%4
        const h=length*(.82+variations()*.171)
        for(let fold=0;fold<9;fold++){
          const u=fold/9, u2=(fold+1)/9
          const hem=(u:number)=>origin-h+.018*Math.sin((u+n)*5.2)
          const depth=(u:number)=>anchor+.05+.043*Math.sin(5*Math.PI*u+.514*n)
          market.quad(at(x+.643*u,hem(u),depth(u)),at(x+.643*u2,hem(u2),depth(u2)),
            at(x+.643*u2,origin,depth(u2)),at(x+.643*u,origin,depth(u)),
            neutral.clone().multiplyScalar(fold%3===1?.717:1.244),[(index+u)*.25,.003,(index+u2)*.25,.498])
        }
      }
    }
    if(shop===4){
      for(const x of [-1.53,1.49]){
        const size=x<0?.71:.579
        stone.box(at(x,1.67,.109),size+.062,size+.062,.071,yaw,0x36251e)
        market.panel(at(x,1.67,.146),along.clone().multiplyScalar(size),v(0,size,0),neutral,tile(1,2,2))
      }
    }
    if(k!==3 && [1,3,13,19,28,35,39].includes(shop)){
      market.panel(at(-.895,.429,-.298),along.clone().multiplyScalar(.475),v(0,.471,0),neutral,tile(0,2,2))
    }
    // Weathered paper, repointed masonry and mismatched roadside repairs.
    for(let j=0;j<4;j++) {
      const x=(j%2?1:-1)*(2.713+rand()*.109)
      const y=.979+rand()*1.111
      const axis=along.clone().applyAxisAngle(out,(rand()-.5)*.21)
      posters.panel(at(x,y,.127+j*.003),axis.clone().multiplyScalar(.31+rand()*.1),
        out.clone().cross(axis).multiplyScalar(.49+rand()*.19),neutral,tile(Math.floor(rand()*8),4,2))
    }
    if(k===3||k===2) {
      brick.panel(at(0,H-.54,.103),along.clone().multiplyScalar(5.19*f),v(0,.368,0),0xc39f92,[0,0,1.59,.128])
      for(let j=0;j<2;j++)brick.panel(at(j?2.42:-2.42,5.148,.103),along.clone().multiplyScalar(.515),v(0,2.42,0),0xfbcfb8,[0,0,.156,.796])
    }
    if([0,1,4,5].includes(k)){
      this.model('Grille',at(0,3.691,.938),yaw,v(f,h,1),0xc4b6a9,39,false)
      // Duvets on the railing and planters set into the shade.
      if(rand()>.29) {
        const col=canopyColors[Math.floor(rand()*canopyColors.length)]
        const x=rand()*3.61-2
        const length=.71+rand()*.493
        for(let j=0;j<13;j++){
          const u=j/13
          const hem=length+Math.cos(9*u)*.044
          cloth.panel(at(x+u*.985,4.693-hem/2,1.018+.042*Math.cos(u*18)),along.clone().multiplyScalar(.085),
            v(0,h*hem,0),new T.Color(col).multiplyScalar(.69+rand()*.44),[u*1.3,0,(u+.1)*1.3,1.1])
        }
      }
      const x=rand()*2-1
      for(let j=0;j<3;j++){
        stone.box(at(x+j*.38,3.843,.764),.326,.328,.297,yaw,0xb25c34)
        for(let k=0;k<4;k++) {
          const dir=along.clone().applyAxisAngle(up,rand()*2.2-1.1)
          leaves.panel(at(x+j*.38,4.289,.734),dir.multiplyScalar(.607),v(0,.83,0),0x9fd378)
        }
      }
    }
    if(k!==0 && rand()>.21)this.model('Cooler',at(1.437,H-1.66,.429),yaw,v(1,1,1),0xffefe0,38)
    // Sloping fabric valance catches a sliver of light at its edge.
    if(k!==3 && (i%4!==2 || side===1)) {
      const shade=canopyColors[(shop+2)%canopyColors.length]
      const over=.978+rand()*.817
      const n=17
      for(let j=0;j<n;j++){
        const x=(j/n-.5)*4.927,r=x+4.928/n
        const c=new T.Color((k===0||k===4) && j%2===0?0xffd599:shade).multiplyScalar(.82+.18*rand())
        const low=2.273-.082*Math.sin(j/n*Math.PI)
        cloth.quad(at(x,low,over),at(r,low,over),at(r,2.527,.167),at(x,2.527,.167),c)
        cloth.quad(at(x,low-.167,over),at(r,low-.169,over),at(r,low,over),at(x,low,over),c.clone().multiplyScalar(.74))
      }
      for(const x of [-2.443,2.443])metal.box(at(x,2.279,over*.51),.048,.058,over,yaw,0x613e2c)
    }
  }
  private props(){
    for(const o of obstacles){
      const yaw=-o.side*Math.PI/2-heading(o.s)
      const p=point(o.x,curbHeight,o.s)
      const which={chai:'Chai',fruit:'Fruit',pole:'Utility',crate:'Crate'}[o.kind]
      this.model(which,p,yaw,v(1,1,1),neutral,o.kind==='pole'?57:37)
      this.shadows.add(p.clone().addScaledVector(up,.012),o.halfS*3+.38,o.halfX*3+.4,yaw)
      if(o.kind==='chai'){
        this.shadows.add(p.clone().addScaledVector(up,.011),2.93,1.43,yaw)
        const local=(x:number,y:number,z:number)=>p.clone().add(v(x,y,z).applyAxisAngle(up,yaw))
        const across=v(1,0,0).applyAxisAngle(up,yaw)
        const out=v(0,0,1).applyAxisAngle(up,yaw)
        for(const sign of [-1,1]){
          this.surfaces.market.panel(local(sign*1.066,.491,.0),out.clone().multiplyScalar(-sign*.61),v(0,.607,0),
            neutral,tile(0,2,2))
          this.surfaces.metal.box(local(sign*1.069,.49,.362),.025,.6,.037,yaw,0xdb912a)
          this.surfaces.metal.box(local(sign*1.069,.49,-.362),.025,.6,.037,yaw,0xdb912a)
          for(const x of [.1,.57,.985]) this.surfaces.metal.box(local(x*sign,.527,.534),.026,.481,.012,yaw,0x4f3426)
        }
        this.sign(40,local(0,.478,.557),across.clone().multiplyScalar(1.224),.375)
        for(const [i,x] of [.312,.745].entries()){
          const top=local(x,1.723,.296)
          const size=i===0?.537:.446
          this.surfaces.steam.panel(top,across.clone().multiplyScalar(size),v(0,.618,0))
          this.surfaces.steam.panel(top,out.clone().multiplyScalar(size),v(0,.586,0))
        }
        this.sign(40,p.clone().add(v(0,1.943,.698).applyAxisAngle(up,yaw)),v(2.227,0,0).applyAxisAngle(up,yaw),.262)
      }
      if(o.kind==='fruit')for(const x of [-.693,.693]) for(const z of [-.476,.476]){
        this.shadows.add(p.clone().add(v(x,.027,z).applyAxisAngle(up,yaw)),.791,.569,yaw)
      }
      if(o.kind==='crate')this.model(which,p.clone().add(v(0,.36,0)),yaw+.12,v(.99,1,.99),0xf3eba6,37)
    }
  }
  private horizon() {
    const {stone,metal}=this.surfaces
    // Silhouette remains legible down the full curve. Terminate the physical
    // block with a painted gateway at each end, not an invisible barrier.
    for(const dir of [1,-1]){
      const s=dir>0?120:0, x=center(s)
      this.model('Minaret',point(x-dir*2.43,0,s+dir*6),0,v(1.32,1.221,1.32),neutral,157,false)
      this.model('Dome',point(x+dir*2.62,0,s+dir*12),0,v(1.22,1.164,1.22),neutral,168,false)
      for(let i=-3;i<=3;i++){
        const h=5+this.rand()*5.5
        stone.box(point(x+i*4,h/2,s+dir*5.2),4,h,3.5,0,wallColors[(i+3)%6])
        stone.box(point(x+i*4,h+.05,s+dir*5.2),4.1,.18,3.78,0,0xf4cf94)
      }
      stone.box(point(x,3.2,s+dir*1.659),11,6.6,2.33,0,0xe7b579)
      for(const q of [-1,1]){
        stone.box(point(x+q*3.03,3.119,s+dir*.442),.992,6.71,1.031,0,0xf2d59e)
        stone.box(point(x+q*3.03,6.68,s+dir*.442),1.23,.31,1.208,0,0xd17c43)
      }
      for(let j=0;j<24;j++){
        const off=(j-11.5)*.208
        const h=2.811+Math.sqrt(6.3-off*off)
        metal.box(point(x+off,h/2,s+dir*.357),.205,h,.271,0,j%2?0x4f3c2c:0x463322)
      }
      for(let j=0;j<20;j++){
        const angle=Math.PI*j/19
        const a=point(x+2.723*Math.cos(angle),2.811+2.723*Math.sin(angle),s+dir*.161)
        stone.panel(a,v(.496*Math.cos(angle),.496*Math.sin(angle),0),v(-.439*Math.sin(angle),.439*Math.cos(angle),0),0xffe1b3)
      }
      stone.box(point(x,6.31,s+dir*.486),10.22,.321,1.143,0,0xf9e0a1)
    }
  }
  private finish(){
    const {signs,shelves,posters,brick,stone,metal,cloth,lamps,leaves,glow,market,steam}=this.surfaces
    const assets=this.assets
    for(const i of six.slice(0,3)){
      const map=assets.tex('shops'+i), wear=assets.tex('shops'+i+'-r')
      signs[i].build(this.root,'Signboards '+i,new T.MeshStandardMaterial({
        map,roughness:.84,roughnessMap:wear,bumpMap:wear,bumpScale:.004,metalness:.04,emissiveMap:map,emissive:0x533721
      }))
    }
    shelves.build(this.root,'Provisions',new T.MeshBasicMaterial({map:assets.tex('shelves'),color:0xd7a478})).renderOrder=4
    const print=assets.material('weave',.87,0,.24)
    print.map=assets.tex('market')
    print.side=T.DoubleSide
    market.build(this.root,'Painted tin and silk',print)
    this.steam=steam.build(this.root,'Tea steam',new T.MeshBasicMaterial({
      map:assets.tex('steam'),transparent:true,opacity:.342,side:T.DoubleSide,depthWrite:false,forceSinglePass:true
    }),false,false)
    this.plumes=new Float32Array(this.steam.geometry.attributes.position.array)
    posters.build(this.root,'Printed notices',new T.MeshLambertMaterial({map:assets.tex('posters')}))
    brick.build(this.root,'Patched brick',assets.material('brick'))
    const rock=assets.material('plaster')
    rock.side=T.DoubleSide
    stone.build(this.root,'Limestone',rock).renderOrder=5
    metal.build(this.root,'Stays',assets.material('paint',.77,.25))
    const linen=assets.material('weave',.87,0,.42)
    linen.side=T.DoubleSide
    cloth.build(this.root,'Awnings',linen,true)
    const leafMat=new T.MeshLambertMaterial({map:assets.tex('leaves'),emissiveMap:assets.tex('leaves'),emissive:0x857338,side:T.DoubleSide,vertexColors:true,alphaTest:.41})
    leaves.build(this.root,'Foliage',leafMat,true)
    lamps.build(this.root,'Filaments',new T.MeshBasicMaterial({color:new T.Color(5,3.55,1.49),vertexColors:true,side:T.DoubleSide}),false,false)
    glow.build(this.root,'Garlands',new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),false,false)
    this.shadows.seal()
    this.batches.finish()
  }
  update(game:Game,fast:boolean){
    const pos=this.steam.geometry.attributes.position
    for(let i=0;i<pos.count;i+=4){
      const t=game.elapsed*2.131+i
      for(const k of [i+2,i+3]) {
        pos.setX(k,this.plumes[k*3]+.081*Math.sin(t))
        pos.setY(k,this.plumes[k*3+1]+.098*Math.cos(t*.84))
      }
    }
    pos.needsUpdate=true
    this.shadows.update(game)
    this.batches.update(game.auto.s,Math.cos(game.auto.yaw),fast)
  }
}
