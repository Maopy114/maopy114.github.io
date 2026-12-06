"use strict";

// Six views rendered at one optical centre give the no-WebGL room a continuous panorama.
window.createStillRoom=function(stage,markers,placeDesk){
  const tour=document.querySelector("#room-tour"),reset=document.querySelector("#room-reset");
  const base="assets/scene/orbit/", centre=[-.11,1.51,-.26];
  const targets={drawing:[-.406,.768,-1.323],sources:[.062,.903,-1.545],board:[.491,.777,-1.300]};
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
    if(mode==="desk"){placeDesk();return;}
    if(mode==="whole"){
      const frame=((Math.round(azimuth*8/Math.PI)%16)+16)%16;
      if(model.dataset.frame!==String(frame)){model.src=base+"view-"+frame+".webp";model.dataset.frame=frame;}
      const fit=clamp(h/w*1.15,1,1.48);
      model.style.transform="scale("+(zoom*fit)+")";
      for(const marker of markers.values())marker.hidden=true;
      return;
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
      node.hidden=Boolean(focus)||depth<=0||px<10||px>w-10||py<12||py>h-12;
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
    if(focus||!pointers.has(e.pointerId))return;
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
  stage.addEventListener("click",e=>{if(dragged&&e.detail){e.preventDefault();e.stopPropagation();}dragged=false;},{capture:true});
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
  return {place,setFocus(id){focus=id;place();},get active(){return mode!=="desk";}};
};
