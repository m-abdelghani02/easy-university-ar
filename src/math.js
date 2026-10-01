import * as THREE from 'three';

// Mathematical z is scene y; mathematical y is scene z.
export function mathValues(a=1,b=1,h=2,fraction=.55){
 const s=a+b,R=Math.sqrt(h/s),r=THREE.MathUtils.clamp(fraction,0,1)*R;
 return {a,b,h,R,r,lower:a*r*r,upper:h-b*r*r,volume:Math.PI*h*h/(2*s),weighted:4*Math.PI*h*R**5/35,shellDensity:2*Math.PI*r*(h-s*r*r)};
}
const material=(color,opacity=1)=>new THREE.MeshStandardMaterial({color,roughness:.32,metalness:.22,emissive:color,emissiveIntensity:.08,transparent:opacity<1,opacity,side:THREE.DoubleSide,depthWrite:opacity===1});
function surface(fn,radius,start,end,nr=28,nt=80){
 const positions=[],indices=[];
 for(let j=0;j<=nr;j++)for(let i=0;i<=nt;i++){const r=radius*j/nr,t=start+(end-start)*i/nt;positions.push(r*Math.cos(t),fn(r),r*Math.sin(t));}
 for(let j=0;j<nr;j++)for(let i=0;i<nt;i++){const k=j*(nt+1)+i;indices.push(k,k+nt+1,k+1,k+1,k+nt+1,k+nt+2);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();return g;
}
export class MathModel{
 constructor(){this.root=new THREE.Group();this.fixed=new THREE.Group();this.dynamic=new THREE.Group();this.root.add(this.fixed,this.dynamic);this.a=1;this.b=1;this.h=2;this.fraction=.55;this.cutaway=true;this.weighted=false;this.progress=0;this.rebuild();}
 disposeGroup(group){group.traverse(o=>{o.geometry?.dispose();if(o.material)for(const m of [].concat(o.material))m.dispose();});group.clear();}
 mesh(geometry,color,opacity=1,group=this.fixed){const mesh=new THREE.Mesh(geometry,material(color,opacity));group.add(mesh);return mesh;}
 tube(points,color,radius=.009,group=this.fixed){if(points.length<2)return;return this.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),Math.max(8,points.length*2),radius,6,false),color,1,group);}
 point(r,t,z){return new THREE.Vector3(r*Math.cos(t),z,r*Math.sin(t));}
 arc(r,z,start,end,color,group=this.fixed,radius=.009){return this.tube(Array.from({length:65},(_,i)=>this.point(r,start+(end-start)*i/64,z)),color,radius,group);}
 rebuild(){
  this.disposeGroup(this.fixed);this.params=mathValues(this.a,this.b,this.h,this.fraction);const p=this.params,start=this.cutaway?Math.PI/2:0,end=Math.PI*2;
  this.start=start;this.end=end;this.root.position.y=-this.h/2;
  this.mesh(surface(r=>this.a*r*r,p.R,start,end),0x3ccce7,.54);
  this.mesh(surface(r=>this.h-this.b*r*r,p.R,start,end),0xa887ff,.44);
  // Coordinate net follows the actual equations, not an illustrative sphere.
  for(let j=1;j<=5;j++){const r=p.R*j/5;this.arc(r,this.a*r*r,start,end,0x268899);this.arc(r,this.h-this.b*r*r,start,end,0x765ca4);}
  for(let i=0;i<=12;i++){const t=start+(end-start)*i/12;for(const upper of [false,true])this.tube(Array.from({length:33},(_,j)=>{const r=p.R*j/32;return this.point(r,t,upper?this.h-this.b*r*r:this.a*r*r);}),upper?0x9572ca:0x43b9ca,.005);}
  this.arc(p.R,this.a*p.R*p.R,0,Math.PI*2,0xffd07a,this.fixed,.016);
  if(this.cutaway)for(const t of [start,end]){
   const points=[];for(let i=0;i<=48;i++){const r=p.R*i/48;points.push(this.point(r,t,this.a*r*r));}for(let i=48;i>=0;i--){const r=p.R*i/48;points.push(this.point(r,t,this.h-this.b*r*r));}
   const vertices=[];for(let i=1;i<points.length-1;i++)vertices.push(...points[0].toArray(),...points[i].toArray(),...points[i+1].toArray());const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.computeVertexNormals();this.mesh(g,0x4daaba,.1);
  }
  const extent=Math.max(1.45,p.R+.3);for(const [direction,color] of [[new THREE.Vector3(1,0,0),0xff857d],[new THREE.Vector3(0,0,1),0x80e6af],[new THREE.Vector3(0,1,0),0xe6efff]]){
   const length=direction.y?this.h+.3:extent;this.tube([new THREE.Vector3(),direction.clone().multiplyScalar(length)],color,.01);const tip=this.mesh(new THREE.ConeGeometry(.045,.14,12),color);tip.position.copy(direction.clone().multiplyScalar(length));tip.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),direction);
  }
  // Floor projection makes the cylindrical r-bound visible.
  this.mesh(new THREE.CircleGeometry(p.R,80).rotateX(-Math.PI/2),0x62ceca,.07).position.y=-.025;
  this.arc(p.R,-.025,0,Math.PI*2,0x47a8b8);
  this.setProgress(this.progress);
 }
 setProgress(progress){
  this.progress=progress;this.disposeGroup(this.dynamic);const p=this.params,r=p.r;
  // A thin cylindrical shell spans the two z-bounds at a chosen radius.
  if(r>1e-6&&p.upper-p.lower>1e-6){const shell=this.mesh(new THREE.CylinderGeometry(r,r,p.upper-p.lower,80,1,true,Math.PI/2-this.end,this.end-this.start),0xffb94f,.28,this.dynamic);shell.position.y=(p.lower+p.upper)/2;
   this.arc(r,p.lower,this.start,this.end,0xffd07a,this.dynamic,.014);this.arc(r,p.upper,this.start,this.end,0xffd07a,this.dynamic,.014);
  }
  const theta=0,lo=this.point(r,theta,p.lower),hi=this.point(r,theta,p.upper);
  this.tube([lo,hi],0xffd07a,.023,this.dynamic);this.tube([new THREE.Vector3(0,-.04,0),this.point(r,0,-.04)],0xffd07a,.015,this.dynamic);
  for(const point of [lo,hi])this.mesh(new THREE.SphereGeometry(.045,12,8),0xffe4ac,1,this.dynamic).position.copy(point);
  // Sweep inner shells: the accumulated volume is a real subdomain 0 <= r <= tR.
  const rr=p.R*progress;if(rr>1e-5){this.mesh(surface(q=>this.a*q*q,rr,this.start,this.end,16,48),0x7ce4a6,.36,this.dynamic);this.mesh(surface(q=>this.h-this.b*q*q,rr,this.start,this.end,16,48),0x7ce4a6,.3,this.dynamic);const bottom=this.a*rr*rr,top=this.h-this.b*rr*rr;if(top>bottom){const fill=this.mesh(new THREE.CylinderGeometry(rr,rr,top-bottom,64,1,true,Math.PI/2-this.end,this.end-this.start),0x7ce4a6,.16,this.dynamic);fill.position.y=(top+bottom)/2;}}
 }
 anchors(){const p=this.params;return [this.point(p.R*.6,Math.PI, this.a*(p.R*.6)**2),this.point(p.R*.45,Math.PI,this.h-this.b*(p.R*.45)**2),this.point(p.r,0,(p.lower+p.upper)/2)].map(v=>this.root.localToWorld(v));}
}
