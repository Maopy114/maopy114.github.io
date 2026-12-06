import * as T from "three";
import {Parts,finish,groupAt,hideMaterials,rounded,screw} from "./model-tools.js";

export function makeTaskLamp(scene,room,h) {
  hideMaterials(room,["lamp.0","emit.lamp.bulb"]);
  const root=groupAt(scene,-.886,.760,-1.706);root.userData.projectId="lamp";
  const p=new Parts(), enamel=new T.MeshPhysicalMaterial({color:"#a64a2c",roughness:.32,metalness:.34,clearcoat:.66,clearcoatRoughness:.24});
  const arm=finish("#3c4a42",.39,.56),spring=finish("#979c8e",.27,.82);
  const axis=new T.Vector3(0,1,0);
  function between(start,end,geometry,mat) {
    const a=new T.Vector3(...start),b=new T.Vector3(...end),d=b.clone().sub(a);
    geometry.applyQuaternion(new T.Quaternion().setFromUnitVectors(axis,d.normalize()));
    const c=a.add(b).multiplyScalar(.5);p.add(geometry,mat,c.x,c.y,c.z);
  }
  function bar(a,b,w,d,mat) {
    const length=new T.Vector3(...a).distanceTo(new T.Vector3(...b));between(a,b,rounded(w,length,d,Math.min(2,w/4)),mat);
  }
  function coil(start,end,r,turns){
    const a=new T.Vector3(...start),b=new T.Vector3(...end),v=b.clone().sub(a),dir=v.clone().normalize();
    const right=new T.Vector3(0,0,1).cross(dir).normalize(),up=dir.clone().cross(right),points=[];
    for(let i=0;i<=turns*9;i++){
      const t=i/(turns*9),theta=t*2*Math.PI*turns;
      points.push(a.clone().addScaledVector(v,t).addScaledVector(right,r*Math.cos(theta)).addScaledVector(up,r*Math.sin(theta)).toArray());
    }
    p.tube(spring,points,1.25,turns*11,6);
  }
  function hinge(x,y,z,r){
    p.cylinder(h.seam,r+2,r+2,25,x,y,z,36,Math.PI/2);
    p.cylinder(arm,r,r,31,x,y,z,36,Math.PI/2);
    for(const side of [-1,1]){
      p.cylinder(h.brass,r*.75,r*.75,2,x,y,z+side*16,32,Math.PI/2);
      p.cylinder(h.steel,r*.44,r*.44,3.5,x,y,z+side*17.6,6,Math.PI/2);
      if(side===1)screw(p,h.alloy,h.seam,x,y,z+19.6,r*.25);
    }
  }
  function lathe(stations){return new T.LatheGeometry(stations.map(([r,y])=>new T.Vector2(r,y)),72);}
  p.add(lathe([[1,1],[68,1],[72,3],[72,7],[70,9],[60,14],[42,18],[19,20],[1,20]]),enamel);
  p.cylinder(h.rubber,70,69,3,0,2,0,64);
  p.cylinder(h.brass,14,17,3,0,21,0,36);p.cylinder(arm,10,12,27,0,35,0,32);
  p.box(h.recess,20,6,12,38,13,9,2);p.box(h.orange,13,6,8,37,17,9,1.7);
  p.tube(h.rubber,[[0,8,-65],[-27,5,-77],[-70,4,-63],[-112,6,-78],[-151,8,-116]],2.6,35);
  const low=[0,66,0],joint=[-60,339,14],tip=[255,578,64];
  for(const z of [-10,10]){
    bar([low[0]-7,low[1],z],[joint[0]-8,joint[1],joint[2]+z],10,4.5,arm);
    bar([low[0]+13,low[1],z],[joint[0]+17,joint[1]-8,joint[2]+z],8,4.5,arm);
    bar([joint[0],joint[1]+8,joint[2]+z],[tip[0],tip[1]+2,tip[2]+z],11,5.2,arm);
    bar([joint[0]+10,joint[1]-13,joint[2]+z],[tip[0]+4,tip[1]-15,tip[2]+z],8,4.2,arm);
  }
  coil([-1,90,16],[-14,190,18],5,25);coil([-31,261,25],[-52,320,29],4.7,17);
  coil([-23,351,29],[73,428,43],4.7,27);
  p.tube(h.rubber,[[3,49,-7],[-20,145,-9],[-57,301,9],[-65,335,9],[-29,370,15],[112,466,35],[249,567,59],[274,595,76]],2.5,89);
  hinge(...low,16);hinge(...joint,16);hinge(...tip,12);
  bar([255,578,64],[275,593,88],10,13,h.brass);
  p.build(root);
  const shade=new T.Group();shade.position.set(275,485,100);shade.rotation.x=-.36;shade.rotation.z=-.12;root.add(shade);
  const sp=new Parts(),inner=finish("#e0d4b5",.51,.08,{side:T.DoubleSide});
  const outline=[[98,0],[100,1.7],[100,4],[95,7.3],[82,14],[66,25],[51,40],[40,62],[33,84],[33,103],[30,105],[24,106],[23,112],[16,112]];
  sp.add(lathe(outline),enamel);sp.add(lathe(outline.slice(0,10).reverse().map(([r,y])=>[r-1.8,y+.35])),inner);
  sp.add(new T.TorusGeometry(98.5,1.5,8,72),h.brass,0,1.5,0,Math.PI/2);
  sp.cylinder(arm,19,22,12,0,111,0,32);sp.cylinder(h.brass,8,10,7,0,120,0,24);
  for(let i=0;i<11;i++){const a=i*Math.PI*2/11;sp.add(rounded(2.9,14,1, .45),h.seam,32.5*Math.sin(a),91,32.5*Math.cos(a),0,a);}
  sp.cylinder(h.edge,16,16,20,0,66,0,32);for(let i=0;i<5;i++)sp.cylinder(h.brass,13,13,1.4,0,52+i*2.6,0,24);
  sp.build(shade);
  const bulbMat=new T.MeshStandardMaterial({color:"#e4c99a",roughness:.32,emissive:"#ffd183",emissiveIntensity:2.1});
  const bulb=new T.Mesh(lathe([[1,6],[9,8],[18,15],[23,24],[23.5,32],[21,39],[15,46],[12,53]]),bulbMat);
  shade.add(bulb);
  return {group:root,set(on){bulbMat.emissiveIntensity=on?2.6:.02;inner.emissive.set(on?"#6c421e":"#000000");}};
}
