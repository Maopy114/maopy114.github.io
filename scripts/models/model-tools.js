import * as T from "three";
import {RoundedBoxGeometry} from "three/addons/geometries/RoundedBoxGeometry.js";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";

export const UP = -Math.PI / 2;
const partTransform = new T.Matrix4();
const p = new T.Vector3(), q = new T.Quaternion(), e = new T.Euler(), unit = new T.Vector3(1,1,1);

export function canvasMap(width,height,paint) {
  const canvas=document.createElement("canvas");
  canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext("2d");
  if(paint)paint(ctx,width,height);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return map;
}

export function random(seed) {
  let state=seed>>>0;
  return ()=>{state=(Math.imul(1664525,state)+1013904223)>>>0;return state/4294967296;};
}

export function stroke(ctx,points,ink,width=1) {
  ctx.strokeStyle=ink;ctx.lineWidth=width;ctx.beginPath();
  points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();
}

export function lettering(ctx,value,x,y,size,ink,bold=false,align="left") {
  ctx.font=(bold?"700 ":"500 ")+size+'px "Cascadia Mono",Consolas,"Microsoft YaHei",monospace';
  ctx.textAlign=align;ctx.fillStyle=ink;ctx.fillText(value,x,y);ctx.textAlign="left";
}

export function finish(color,roughness=.55,metalness=0,extra={}) {
  return new T.MeshStandardMaterial({color,roughness,metalness,...extra});
}

export function rounded(w,h,d,r,segments=2) {
  return new RoundedBoxGeometry(w,h,d,segments,Math.min(r,w/2,h/2,d/2));
}

export function groupAt(scene,x,y,z,yaw=0) {
  const group=new T.Group();
  group.position.set(x,y,z);group.rotation.y=yaw;group.scale.setScalar(.001);
  scene.add(group);
  return group;
}

// Each station describes the width, height, corner radius, depth and centre of a moulded cross-section.
// The same continuous topology can turn back into a front opening or close onto a flat end cap.
export function profile(stations,{front=true,back=true,steps=7}={}) {
  const pos=[],uv=[],indices=[];
  const makeRing=([w,h,r,z,cx=0,cy=0])=>{
    const points=[];
    for(const [ox,oy,start] of [[1,1,0],[-1,1,Math.PI/2],[-1,-1,Math.PI],[1,-1,3*Math.PI/2]]){
      for(let j=0;j<=steps;j++){
        const a=start+j*Math.PI/(2*steps);
        points.push([cx+ox*(w/2-r)+r*Math.cos(a),cy+oy*(h/2-r)+r*Math.sin(a),z]);
      }
    }
    return points;
  };
  const rings=stations.map(makeRing),n=rings[0].length;
  const w=stations[0][0],h=stations[0][1];
  function vertex(v){pos.push(...v);uv.push(v[0]/w+.5,v[1]/h+.5);return pos.length/3-1;}
  for(const ring of rings)ring.forEach(vertex);
  for(let k=0;k<rings.length-1;k++)for(let i=0;i<n;i++){
    const a=k*n+i,b=k*n+(i+1)%n;
    indices.push(a,b,b+n,a,b+n,a+n);
  }
  function cap(ring,isFront) {
    const center=ring.reduce((a,v)=>[a[0]+v[0]/n,a[1]+v[1]/n,v[2]],[0,0,0]);
    const c=vertex(center),s=pos.length/3;ring.forEach(vertex);
    for(let i=0;i<n;i++){
      const a=s+i,b=s+(i+1)%n;
      indices.push(c,isFront?a:b,isFront?b:a);
    }
  }
  if(back)cap(rings[0],false);
  if(front)cap(rings.at(-1),true);
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute(pos,3));
  g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();
  return g;
}

// The mouldings, vents and small hardware stay independently modelled but share a draw call per finish.
export class Parts {
  constructor(){this.materials=new Map();}
  add(geometry,material,x=0,y=0,z=0,rx=0,ry=0,rz=0) {
    if(geometry.index){const flat=geometry.toNonIndexed();geometry.dispose();geometry=flat;}
    if(!geometry.attributes.uv)geometry.setAttribute("uv",new T.Float32BufferAttribute(new Float32Array(geometry.attributes.position.count*2),2));
    for(const name of Object.keys(geometry.attributes))if(!["position","normal","uv"].includes(name))geometry.deleteAttribute(name);
    geometry.clearGroups();
    geometry.applyMatrix4(partTransform.compose(p.set(x,y,z),q.setFromEuler(e.set(rx,ry,rz)),unit));
    const list=this.materials.get(material)||[];list.push(geometry);this.materials.set(material,list);
  }
  box(mat,w,h,d,x,y,z,r=0) {this.add(r?rounded(w,h,d,r):new T.BoxGeometry(w,h,d),mat,x,y,z);}
  cylinder(mat,rt,rb,length,x,y,z,faces=20,rx=0,rz=0) {
    this.add(new T.CylinderGeometry(rt,rb,length,faces),mat,x,y,z,rx,0,rz);
  }
  tube(mat,points,radius,tubular=30,sides=7) {
    const path=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)),false,"centripetal");
    this.add(new T.TubeGeometry(path,tubular,radius,sides,false),mat);
  }
  build(group,cast=true) {
    for(const [material,list] of this.materials){
      const geometry=mergeGeometries(list,false);
      const mesh=new T.Mesh(geometry,material);mesh.castShadow=cast;mesh.receiveShadow=true;
      group.add(mesh);list.forEach(g=>g.dispose());
    }
    this.materials.clear();
  }
}

export function plane(parent,width,height,mat,x,y,z,rx=0,ry=0,rz=0) {
  const mesh=new T.Mesh(new T.PlaneGeometry(width,height),mat);
  mesh.position.set(x,y,z);mesh.rotation.set(rx,ry,rz);
  parent.add(mesh);return mesh;
}

export function hardware() {
  const rng=random(88),grain=canvasMap(256,256,(c,w,h)=>{
    const image=c.createImageData(w,h);
    for(let i=0;i<image.data.length;i+=4){
      const value=100+Math.floor(rng()*90);
      image.data[i]=image.data[i+1]=image.data[i+2]=value;image.data[i+3]=255;
    }
    c.putImageData(image,0,0);
  });
  grain.colorSpace=T.NoColorSpace;grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.repeat.set(5,5);
  const flecks=canvasMap(384,384,(c,w,h)=>{
    const data=c.createImageData(w,h);
    for(let i=0;i<data.data.length;i+=4){
      const value=227+Math.floor(rng()*27)-(rng()<.016?22:0);
      data.data[i]=value;data.data[i+1]=value;data.data[i+2]=value-1;data.data[i+3]=255;
    }
    c.putImageData(data,0,0);
  });
  flecks.wrapS=flecks.wrapT=T.RepeatWrapping;flecks.repeat.set(2.7,2.7);
  const cast=color=>finish(color,.54,.035,{map:flecks,bumpMap:grain,bumpScale:.00036});
  return {
    ivory:cast("#ccc5a7"), edge:cast("#a9a78f"), linen:cast("#e0d8bc"), green:cast("#62736b"),
    teal:cast("#344e4b"), rubber:finish("#191e1c",.79), seam:finish("#303732",.72),
    recess:finish("#0c1414",.8), steel:finish("#a4aa9f",.29,.83),
    alloy:finish("#c0c7bb",.32,.72), brass:finish("#bd965a",.35,.75),
    orange:cast("#b95432"), darkInk:finish("#39413b",.58,.18)
  };
}

export function screw(parts,metal,slot,x,y,z,r=2,face="front") {
  if(face==="front"){
    parts.cylinder(metal,r,r*.88,.9,x,y,z,12,Math.PI/2);
    parts.add(new T.BoxGeometry(r*1.28,r*.20,.16),slot,x,y,z+.49,0,0,.63);
    parts.add(new T.BoxGeometry(r*.20,r*1.05,.16),slot,x,y,z+.49,0,0,.63);
  }else{
    parts.cylinder(metal,r,r*.90,.8,x,y,z,12);
    parts.add(new T.BoxGeometry(r*1.29,.12,r*.20),slot,x,y+.45,z,0,.63);
    parts.add(new T.BoxGeometry(r*.21,.12,r*1.04),slot,x,y+.45,z,0,.63);
  }
}

export function hideMaterials(room,names) {
  for(const name of names)for(const mesh of room.byMat.get(name)||[])mesh.visible=false;
}
