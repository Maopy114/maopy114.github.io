import * as T from "three";
import {canvasMap,finish,plane,UP} from "./model-tools.js";

const bounds={west:-1.8,east:1.5,north:-2,south:1};
const sides=Object.keys(bounds);
function nearestWall(x,z) {
  const distances=[x-bounds.west,bounds.east-x,z-bounds.north,bounds.south-z].map(Math.abs);
  return sides[distances.indexOf(Math.min(...distances))];
}
// The baked mouldings share one mesh across all four walls. Partition only its indices
// once; each piece keeps the original geometry attributes, lightmap coordinates and shader.
function split(mesh,classify,groups) {
  const source=mesh.geometry,pos=source.attributes.position,index=source.index?.array;
  const ids=new Map();
  for(let i=0;i<(index?.length||pos.count);i+=3){
    const a=index?index[i]:i,b=index?index[i+1]:i+1,c=index?index[i+2]:i+2;
    const side=classify((pos.getX(a)+pos.getX(b)+pos.getX(c))/3,(pos.getY(a)+pos.getY(b)+pos.getY(c))/3,(pos.getZ(a)+pos.getZ(b)+pos.getZ(c))/3);
    if(!ids.has(side))ids.set(side,[]);
    ids.get(side).push(a,b,c);
  }
  for(const [side,indices] of ids) {
    const g=new T.BufferGeometry();
    for(const [name,attribute] of Object.entries(source.attributes))g.setAttribute(name,attribute);
    g.setIndex(indices);
    const fragment=new T.Mesh(g,mesh.material);fragment.applyMatrix4(mesh.matrixWorld);
    groups[side].add(fragment);
  }
}
function baseAndCaps(groups,display) {
  const stone=finish("#a79c84",.79),edge=finish("#493e33",.67),band=finish("#837557",.51,.15);
  const box=(parent,w,h,d,x,y,z,mat)=>{
    const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),mat);mesh.position.set(x,y,z);parent.add(mesh);
  };
  box(display,3.42,.135,3.12,-.15,-.074,-.50,edge);
  box(display,3.42,.012,3.12,-.15,-.018,-.50,band);
  for(const side of sides){
    const across=side==="north"||side==="south",coordinate=bounds[side];
    const sign=side==="north"||side==="west"?-1:1;
    if(side==="north"){
      for(const [width,height,x,y] of [[.75,2.70,-1.425,1.35],[.35,2.70,1.385,1.35],[2.23,.80,.06,.40],[2.23,.10,.06,2.65]])
        box(groups.north,width,height,.061,x,y,coordinate-.038,stone);
      continue;
    }
    box(groups[side],across?3.42:.061,2.702,across?.061:3.12,across?-.15:coordinate+sign*.038,1.348,across?coordinate+sign*.038:-.50,stone);
  }
  // A cut foundation casts a soft contact shadow on the neutral background.
  const tex=canvasMap(192,192,(c,w,h)=>{
    const wash=c.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);
    wash.addColorStop(0,"rgba(4,10,12,.78)");wash.addColorStop(.45,"rgba(4,10,12,.54)");wash.addColorStop(1,"rgba(4,10,12,0)");
    c.fillStyle=wash;c.fillRect(0,0,w,h);
  });
  plane(display,7.2,6.7,new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,toneMapped:false}),-.15,-.158,-.50,UP);
}
export function prepareCutaway(scene,room,props,night,windowImage) {
  const display=new T.Group(), groups={always:new T.Group()}, original=[];
  const attachments={north:[],east:[props.stations.eastWall],south:[props.studio.wall],west:[]};
  for(const side of sides)groups[side]=new T.Group();
  display.add(...Object.values(groups));display.visible=false;scene.add(display);
  for(const [name,meshes] of room.byMat){
    if(["wall","skirting","cove","brass","dark","wire","mug"].includes(name)){
      const sharedHardware=["brass","dark","wire","mug"].includes(name);
      const classify=(x,y,z)=>{
        if(sharedHardware){
          if(z<-1.83 && y>2.42)return "north";
          if(x>1.426 && y>1.17)return "east";
          return "always";
        }
        return nearestWall(x,z);
      };
      for(const mesh of meshes){original.push(mesh);split(mesh,classify,groups);}
    }else if(name==="ceiling")original.push(...meshes);
    else if(/^(sill|curtain|curtain_tieback|window[._].*|poster.*)$/.test(name))attachments.north.push(...meshes);
    else if(/^(frame\.|cork\.)/.test(name))attachments.east.push(...meshes);
  }
  if(props.rainGlass)attachments.north.push(props.rainGlass);
  if(windowImage){
    windowImage.colorSpace=T.SRGBColorSpace;
    const pane=plane(groups.north,2.20,1.80,new T.MeshBasicMaterial({map:windowImage,toneMapped:false}),.06,1.70,-2.151);
    pane.name="View beyond the window";pane.userData.projectId="window";
  }
  original.push(props.studio.ceiling);
  baseAndCaps(groups,display);
  function apply(position) {
    const outside=position.x<bounds.west+.04||position.x>bounds.east-.04||position.z<bounds.north+.04||position.z>bounds.south-.04||position.y>2.65;
    if(display.visible!==outside){
      display.visible=outside;
      for(const obj of original)obj.visible=!outside;
      if(night){night.root.visible=!outside;night.sky.visible=!outside;}
    }
    const visible={west:position.x>bounds.west,east:position.x<bounds.east,north:position.z>bounds.north,south:position.z<bounds.south};
    for(const side of sides){
      groups[side].visible=visible[side];
      for(const mesh of attachments[side])mesh.visible=!outside||visible[side];
    }
  }
  return {apply,display};
}
