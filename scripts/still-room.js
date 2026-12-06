"use strict";

// Six views rendered at one optical centre give the no-WebGL room a continuous panorama.
window.createStillRoom=function(stage,markers,placeDesk,activate,onHover){
  const tour=document.querySelector("#room-tour"),reset=document.querySelector("#room-reset");
  const base="assets/scene/orbit/", centre=[-.11,1.51,-.26];
  const targets=Object.fromEntries(Object.values(window.Studio.items).map(o=>[o.id,o.point]));
  const picture=document.querySelector("#scene-image"),maps=window.StudioPicks;let pixels=null;
  const faces={north:"rotateY(0deg)",east:"rotateY(-90deg)",south:"rotateY(180deg)",west:"rotateY(90deg)",up:"rotateX(-90deg)",down:"rotateX(90deg)"};
  const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
  const panorama=document.createElement("div"),cube=document.createElement("div"),model=document.createElement("img");
  panorama.className="still-panorama";cube.className="still-cube";panorama.append(cube);
  model.className="still-cutaway";model.alt="";model.draggable=false;
  panorama.setAttribute("aria-hidden","true");panorama.hidden=model.hidden=true;
  stage.insertBefore(panorama,stage.querySelector(".room-tint"));stage.insertBefore(model,panorama);
  let mode="desk",lastInterior="desk",yaw=.138,pitch=-.426,lens=1,azimuth=0,zoom=1;
  let focus="",drag=null,pinch=0,dragged=false;
  const pointers=new Map();
  if(maps){const image=new Image();image.onload=()=>{
    const canvas=document.createElement("canvas");canvas.width=image.width;canvas.height=image.height;const c=canvas.getContext("2d");
    c.drawImage(image,0,0);pixels=c.getImageData(0,0,canvas.width,canvas.height);
    stage.dataset.hitMap="ready";place();
  };image.src=maps.bitmap;}
  function sourceFrame(){
    if(mode==="whole")return "view-"+model.dataset.frame;
    return picture.currentSrc.split("/").pop()?.split(".")[0]||"desk";
  }
  function fitFrame(){
    const w=stage.clientWidth,h=stage.clientHeight,im=mode==="whole"?model:picture;
    const iw=im.naturalWidth||1024,ih=im.naturalHeight||750;
    const scale=mode==="whole"?Math.min(w/iw,h/ih)*zoom*clamp(h/w*1.15,1,1.48):Math.max(w/iw,h/ih);
    return [iw*scale,ih*scale];
  }
  function sample(frame,u,v){
    const r=maps?.frames[frame];if(!pixels||!r||u<0||u>=1||v<0||v>=1)return "";
    const x=r[0]+Math.floor(u*r[2]),y=r[1]+Math.floor(v*r[3]);return maps.ids[pixels.data[(y*pixels.width+x)*4]]||"";
  }
  function pick(x,y){
    const w=stage.clientWidth,h=stage.clientHeight;
    if(mode!=="pano"){
      const [dw,dh]=fitFrame();return sample(sourceFrame(),.5+(x-w/2)/dw,.5+(y-h/2)/dh);
    }
    const f=h/(2*Math.tan((w/h<.95?83:69)*Math.PI/360))*lens;
    const a=(x-w/2)/f,b=(y-h/2)/f,cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
    const ry=b*cp-sp,rz=-b*sp-cp,vx=a*cy-rz*sy,vz=a*sy+rz*cy;
    const ax=Math.abs(vx),ay=Math.abs(ry),az=Math.abs(vz);let face,u,v;
    if(az>=ax&&az>=ay){face=vz<0?"north":"south";u=(vz<0?vx:-vx)/az;v=ry/az;}
    else if(ax>=ay){face=vx>0?"east":"west";u=(vx>0?vz:-vz)/ax;v=ry/ax;}
    else{face=ry<0?"up":"down";u=vx/ay;v=(ry<0?-vz:vz)/ay;}
    return sample(face,(u+1)/2,(v+1)/2);
  }
  function frameMarkers(){
    const frame=maps?.frames[sourceFrame()];if(!frame||!pixels)return;
    const [dw,dh]=fitFrame(),w=stage.clientWidth,h=stage.clientHeight;
    for(const [id,m] of markers){
      if(mode==="desk"&&["sources","drawing","board"].includes(id))continue;
      const a=frame[4]?.[id];if(!a||focus){m.hidden=true;continue;}
      const x=(w-dw)/2+a[0]*dw,y=(h-dh)/2+a[1]*dh;
      m.hidden=x<5||x>w-5||y<5||y>h-5;m.style.left=x+"px";m.style.top=y+"px";
    }
  }
  picture.addEventListener("load",()=>{if(mode==="desk")frameMarkers();});
  model.addEventListener("load",()=>{if(mode==="whole")frameMarkers();});
  function loadCube(){
    if(cube.childElementCount)return;
    for(const [face,rotation] of Object.entries(faces)){
      const pane=new Image();pane.alt="";pane.draggable=false;pane.src=base+face+".webp";
      pane.style.transform=rotation+" translateZ(-512px)";cube.append(pane);
    }
  }
  function place(){
    const w=stage.clientWidth,h=stage.clientHeight;
    stage.dataset.stillView=mode;stage.dataset.view=mode==="whole"?"whole":"desk";
    tour.hidden=false;reset.hidden=mode==="desk";tour.setAttribute("aria-pressed",String(mode==="whole"));
    model.hidden=mode!=="whole";panorama.hidden=mode!=="pano";
    if(mode==="desk"){placeDesk();frameMarkers();return;}
    if(mode==="whole"){
      const frame=((Math.round(azimuth*8/Math.PI)%16)+16)%16;
      if(model.dataset.frame!==String(frame)){model.src=base+"view-"+frame+".webp";model.dataset.frame=frame;}
      const fit=clamp(h/w*1.15,1,1.48);
      model.style.transform="scale("+(zoom*fit)+")";
      for(const marker of markers.values())marker.hidden=true;
      frameMarkers();return;
    }
    loadCube();
    const fov=(w/h<.95?83:69)*Math.PI/180,perspective=h/(2*Math.tan(fov/2))*lens;
    panorama.style.perspective=perspective+"px";
    cube.style.transform="translateZ("+perspective+"px) rotateX("+pitch+"rad) rotateY("+yaw+"rad)";
    for(const [id,[x,y,z]] of Object.entries(targets)){
      const dx=x-centre[0],dy=centre[1]-y,dz=z-centre[2];
      const vx=dx*Math.cos(yaw)+dz*Math.sin(yaw),rz=dz*Math.cos(yaw)-dx*Math.sin(yaw);
      const vy=dy*Math.cos(pitch)-rz*Math.sin(pitch),depth=-dy*Math.sin(pitch)-rz*Math.cos(pitch);
      const px=w/2+perspective*vx/depth,py=h/2+perspective*vy/depth;
      const node=markers.get(id);
      node.hidden=Boolean(focus)||depth<=0||px<10||px>w-10||py<12||py>h-12||(pixels&&pick(px,py)!==id);
      if(!node.hidden){node.style.left=px+"px";node.style.top=py+"px";}
    }
  }
  function select(next){
    mode=next;
    if(next!=="whole")lastInterior=next;
    place();
  }
  function home(){yaw=.138;pitch=-.426;lens=1;azimuth=0;zoom=1;select("desk");}
  function toggle(){select(mode==="whole"?lastInterior:"whole");}
  function turn(dx,dy){
    if(mode==="whole")azimuth-=dx;
    else{mode=lastInterior="pano";yaw-=dx;pitch=clamp(pitch+dy,-1.48,1.48);}
    place();
  }
  function dolly(delta){
    if(mode==="whole")zoom=clamp(zoom*Math.exp(-delta),.70,1.58);
    else{mode=lastInterior="pano";lens=clamp(lens*Math.exp(-delta),.72,1.8);}
    place();
  }
  function gap(){const [a,b]=pointers.values();return Math.hypot(b.x-a.x,b.y-a.y);}
  stage.addEventListener("pointerdown",e=>{
    if(focus||e.button!==0)return;
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pointers.size===2){dragged=true;pinch=gap();return;}
    drag={id:e.pointerId,x:e.clientX,y:e.clientY};dragged=false;
  });
  stage.addEventListener("pointermove",e=>{
    if(focus)return;
    if(!pointers.has(e.pointerId)){if(e.pointerType==="mouse"&&pixels){const r=stage.getBoundingClientRect(),id=pick(e.clientX-r.left,e.clientY-r.top);stage.dataset.hover=id;onHover(id);}return;}
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pointers.size===2){const d=gap();if(d>4&&pinch>4)dolly(Math.log(pinch/d));pinch=d;return;}
    if(!drag||drag.id!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!dragged&&Math.hypot(dx,dy)<6)return;
    dragged=true;stage.setPointerCapture(e.pointerId);stage.classList.add("dragging");
    turn(dx/stage.clientWidth*Math.PI*1.52,dy/stage.clientHeight*1.98);drag.x=e.clientX;drag.y=e.clientY;
  });
  function stop(e){
    if(!pointers.delete(e.pointerId))return;
    if(stage.hasPointerCapture(e.pointerId))stage.releasePointerCapture(e.pointerId);
    if(pointers.size===1){const [[id,p]]=pointers;drag={id,...p};pinch=0;return;}
    stage.classList.remove("dragging");drag=null;
  }
  for(const type of ["pointerup","pointercancel","pointerleave"])stage.addEventListener(type,stop);
  stage.addEventListener("pointerleave",()=>{stage.dataset.hover="";onHover("");});
  stage.addEventListener("click",e=>{
    const r=stage.getBoundingClientRect(),id=!dragged&&!focus&&e.detail&&pixels?pick(e.clientX-r.left,e.clientY-r.top):"";
    if(dragged&&e.detail||id){e.preventDefault();e.stopPropagation();}
    dragged=false;
    if(id)activate(id,markers.get(id)||stage);
  },{capture:true});
  stage.addEventListener("wheel",e=>{if(focus)return;e.preventDefault();dolly(clamp(e.deltaY*(e.deltaMode===1?16:1)*.0014,-.4,.4));},{passive:false});
  stage.addEventListener("keydown",e=>{
    if(focus||e.target!==stage)return;
    const steps={ArrowLeft:[.23,0],ArrowRight:[-.23,0],ArrowUp:[0,.11],ArrowDown:[0,-.11]};
    if(steps[e.key])turn(...steps[e.key]);
    else if(e.key==="Home")home();
    else if(["=","+","-"].includes(e.key))dolly(e.key==="-"?.16:-.16);
    else return;
    e.preventDefault();
  });
  tour.addEventListener("click",toggle);reset.addEventListener("click",home);
  const initialView=stage.dataset.view || (new URLSearchParams(location.search).get("view")==="room"?"whole":"desk");
  if(initialView==="whole")select("whole");else home();
  return {place,view(id){if(id==="seat")home();else if(id==="door")toggle();else{yaw=0;pitch=-.09;lens=1;select("pano");}},setFocus(id){focus=id;place();},get active(){return mode!=="desk";}};
};
