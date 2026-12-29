import {Matrix4,Quaternion,Vector3,type Bone,type SkinnedMesh} from 'three'
import {smooth} from '../street'

// The walk clip plants precisely on a straight line. When steering around
// a pole or stepping aside, keep the support foot in world space. Solve
// thigh and shin rotations without scaling the mesh or stretching bones.
export class FootPlant {
  private thigh:Bone
  private shin:Bone
  private ankle:Bone
  private held=false
  private modified=false
  private contact=new Vector3()
  private shift=new Vector3()
  private old=[new Quaternion(),new Quaternion(),new Quaternion()]
  private hipsInverse=new Matrix4()
  private upper=new Vector3()
  private lower=new Vector3()
  private joint=new Vector3()
  private desired=new Vector3()
  private world=new Vector3()
  private a=new Quaternion()
  private b=new Quaternion()
  private c=new Quaternion()
  private adjust=new Quaternion()

  constructor(mesh:SkinnedMesh,private side:'L'|'R') {
    this.thigh=mesh.skeleton.getBoneByName('Thigh'+side)!
    this.shin=mesh.skeleton.getBoneByName('Shin'+side)!
    this.ankle=mesh.skeleton.getBoneByName('Foot'+side)!
  }
  // Three's property mixer can skip a write when the source key didn't
  // change. Always restore the last uncorrected pose before advancing it.
  restore(){
    if(!this.modified)return
    this.thigh.quaternion.copy(this.old[0])
    this.shin.quaternion.copy(this.old[1])
    this.ankle.quaternion.copy(this.old[2])
    this.modified=false
  }
  reset(){
    this.held=false
    this.shift.setScalar(0)
  }
  apply(time:number,weight:number) {
    if(weight<.01 || (!this.held&&weight<.83&&this.shift.lengthSq()===0)){this.reset();return}
    const phase=(time+(this.side==='R'?.5:0))%1
    const {thigh,shin,ankle,upper,lower,world,desired,joint,a,b,c}=this
    const hips=thigh.parent!
    hips.updateWorldMatrix(true,false)
    this.old[0].copy(thigh.quaternion)
    this.old[1].copy(shin.quaternion)
    this.old[2].copy(ankle.quaternion)
    a.copy(thigh.quaternion)
    b.multiplyQuaternions(a,shin.quaternion)
    c.multiplyQuaternions(b,ankle.quaternion)
    upper.copy(shin.position).applyQuaternion(a)
    lower.copy(ankle.position).applyQuaternion(b)
    world.copy(thigh.position).add(upper).add(lower).applyMatrix4(hips.matrixWorld)
    if(phase<.5){
      if(!this.held)this.contact.copy(world)
      this.held=true
      this.shift.subVectors(this.contact,world)
      this.shift.y=0
      this.shift.clampLength(0,.114)
    }else{
      this.held=false
    }
    const correction=(1-smooth((phase-.5)/.22))*smooth(weight/.985)
    if(correction<.001||this.shift.lengthSq()<1e-12)return
    desired.copy(world).addScaledVector(this.shift,correction)
      .applyMatrix4(this.hipsInverse.copy(hips.matrixWorld).invert()).sub(thigh.position)
    const u=upper.length(),l=lower.length()
    const d=Math.min(desired.length(),u+l-.0001)
    const along=(u*u-l*l+d*d)/(2*d)
    desired.normalize()
    joint.set(0,0,1).addScaledVector(desired,-desired.z).normalize()
      .multiplyScalar(Math.sqrt(Math.max(0,u*u-along*along))).addScaledVector(desired,along)
    const shinAxis=desired.multiplyScalar(d).sub(joint).normalize()
    a.premultiply(this.adjust.setFromUnitVectors(upper.normalize(),joint.normalize()))
    b.premultiply(this.adjust.setFromUnitVectors(lower.normalize(),shinAxis))
    thigh.quaternion.copy(a)
    shin.quaternion.multiplyQuaternions(a.invert(),b)
    ankle.quaternion.multiplyQuaternions(b.invert(),c)
    this.modified=true
  }
}
