"use strict";

window.createWorkshopRenderer = function createWorkshopRenderer(options) {
  if (!window.THREE) return null;
  const canvas=document.createElement("canvas");
  try {
    const context=canvas.getContext("webgl2",options) || canvas.getContext("webgl",options);
    return context ? new window.THREE.WebGLRenderer({...options,canvas,context}) : null;
  } catch { return null; }
};

window.createWorkshopRoom = function createWorkshopRoom(config, openProject) {
  const stage=document.querySelector("#room-stage");
  const picture=document.querySelector("#scene-image");
  const rack=document.querySelector("#hotspots");
  const status=document.querySelector("#gesture-full");
  const markers=new Map();
  let live=null, current="", fallback=false, loading=null, pendingFocus=0, sequence=0, lastDemo=null;
  document.addEventListener("workshop-demo",event=>{
    if(event.detail.id!==current)return;
    lastDemo=event.detail;
    live?.applyDemo(lastDemo);
  });
  for(const project of config.projects){
    const a=document.createElement("a");
    a.className="hotspot";a.href="#project/"+project.id;a.dataset.projectLink=project.id;
    a.setAttribute("aria-label","打开"+project.object);
    const pin=document.createElement("span"),label=document.createElement("span");
    pin.className="hotspot-pin";pin.setAttribute("aria-hidden","true");
    label.className="hotspot-label";label.textContent=project.object;
    a.append(pin,label);rack.append(a);markers.set(project.id,a);
  }
  function placeFallback() {
    if(live || !picture.naturalWidth)return;
    const w=stage.clientWidth,h=stage.clientHeight,iw=picture.naturalWidth,ih=picture.naturalHeight;
    const zoom=Math.max(w/iw,h/ih),dw=iw*zoom,dh=ih*zoom;
    const narrow=iw/ih<1.1,phone=iw/ih<.55;
    for(const project of config.projects){
      const anchor=phone?(project.phonePoint||project.portraitPoint):narrow?project.portraitPoint:project.deskPoint;
      if(!anchor){markers.get(project.id).hidden=true;continue;}
      const px=(w-dw)/2+anchor[0]*dw,py=(h-dh)/2+anchor[1]*dh;
      const marker=markers.get(project.id);
      marker.style.left=(px/w*100)+"%";marker.style.top=(py/h*100)+"%";
      marker.hidden=Boolean(current)||px<12||px>w-12||py<10||py>h-10;
    }
  }
  function posterMode() {
    live=null;fallback=true;stage.dataset.mode="poster";stage.dataset.focus="";
    status.textContent="静态工作台 · 点物件看项目";document.querySelector("#room-reset").hidden=true;
    document.querySelector(".hero").classList.remove("room-focused");
    placeFallback();
  }
  const sizeObserver=new ResizeObserver(placeFallback);sizeObserver.observe(stage);
  picture.addEventListener("load",placeFallback);placeFallback();
  if(location.protocol==="file:") {
    const legacy=document.createElement("script");legacy.src="assets/vendor/three.min.js";document.head.append(legacy);
    posterMode();
  } else {
    stage.dataset.mode="loading";status.textContent="正在打开三维工作室…";
    loading=import("./room-view.js").then(module=>module.enterRoom({
      config,stage,markers,openProject,onLost:posterMode
    })).then(controller=>{
      live=controller;
      if(current && !pendingFocus){
        document.querySelector(".hero").classList.add("room-focused");live.go(current,true);
        if(lastDemo)live.applyDemo(lastDemo);
      }
      return live;
    }).catch(error=>{console.warn("工作室已切换到静态视图。",error);posterMode();return null;});
  }
  return {
    async focus(id, instant=false) {
      current=id||""; lastDemo=null;
      const ticket=++sequence;
      document.querySelector(".hero").classList.toggle("room-focused",Boolean(current)&&!fallback);
      if(live)return live.go(current,instant);
      placeFallback();
      if(!current||!loading||fallback)return true;
      pendingFocus=ticket;
      let timer;
      const timedOut=new Promise(done=>{timer=setTimeout(()=>done(null),3000);});
      const available=await Promise.race([loading,timedOut]);
      clearTimeout(timer);
      if(pendingFocus===ticket)pendingFocus=0;
      if(sequence!==ticket)return false;
      return available ? available.go(current,instant) : true;
    }
  };
};
