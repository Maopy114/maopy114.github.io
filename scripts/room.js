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
  const markers=new Map(),browser=document.querySelector("#crt-browser");
  const pads=new Map([...document.querySelectorAll("[data-on-object]")].map(el=>[el.dataset.onObject,el]));
  const referenceFrame=[1000,700];
  const stillPoints={
    board:{power:[.344079,.876450],start:[.439834,.830156],end:[.599564,.752932]},
    drawing:{"TK-01":[.277045,.529820],"SM-101":[.472058,.437187],"P-02":[.641724,.356595]}
  };
  function placeControls(points) {
    const w=stage.clientWidth,h=stage.clientHeight;
    if(points.screen){
      const [[x1,y1],[x2,y2]]=points.screen;
      const left=Math.max(4,w*x1),right=Math.min(w-4,w*x2);
      const top=Math.max(2,h*y1),bottom=Math.min(h-2,h*y2);
      Object.assign(browser.style,{left:left+"px",top:top+"px",width:(right-left)+"px",height:(bottom-top)+"px"});
      return;
    }
    for(const [id,xy] of Object.entries(points)){
      const pad=pads.get(id);
      if(pad)Object.assign(pad.style,{left:(xy[0]*100)+"%",top:(xy[1]*100)+"%"});
    }
    if(points.start&&points.end){
      const [x,y]=points.start,[x2,y2]=points.end,dx=(x2-x)*w,dy=(y2-y)*h;
      Object.assign(pads.get("dim").style,{left:((x+x2)*50)+"%",top:((y+y2)*50)+"%",
        width:(Math.hypot(dx,dy)+18)+"px",transform:"translate(-50%,-50%) rotate("+Math.atan2(dy,dx)+"rad)"});
    }
  }
  function placeStillControls(){
    const w=stage.clientWidth,h=stage.clientHeight;
    if(current==="sources"){
      const scale=Math.max(w/referenceFrame[0],h/referenceFrame[1]),dw=referenceFrame[0]*scale,dh=referenceFrame[1]*scale;
      const screen=[[.124297,.108504],[.875688,.891473]].map(([x,y])=>[(w-dw+2*x*dw)/(2*w),(h-dh+2*y*dh)/(2*h)]);
      placeControls({screen});
    }else if(stillPoints[current]){
      const scale=Math.min(w/referenceFrame[0],h/referenceFrame[1]),dw=referenceFrame[0]*scale,dh=referenceFrame[1]*scale;
      const fitted=Object.fromEntries(Object.entries(stillPoints[current]).map(([k,[x,y]])=>[k,[(w-dw+2*x*dw)/(2*w),(h-dh+2*y*dh)/(2*h)]]));
      placeControls(fitted);
    }
  }
  let live=null, current="", fallback=false, loading=null, pendingFocus=0, sequence=0, lastDemo=null;
  document.addEventListener("workshop-demo",event=>{
    if(event.detail.id!==current)return;
    lastDemo=event.detail;
    live?.applyDemo(lastDemo);
  });
  for(const project of config.projects){
    const a=document.createElement("a");
    a.className="object-entry";a.href=project.id==="sources"?"#resume":"#project/"+project.id;a.dataset.projectLink=project.id;
    a.setAttribute("aria-label",project.id==="sources"?"打开个人简历":"打开"+project.object);
    a.addEventListener("focus",()=>{if(fallback&&!current)status.textContent=a.getAttribute("aria-label");});
    a.addEventListener("blur",()=>{if(fallback&&!current)status.textContent="静态工作台 · 点物件看项目";});
    rack.append(a);markers.set(project.id,a);
  }
  function placeFallback() {
    if(live)return;
    if(current)placeStillControls();
    if(!picture.naturalWidth)return;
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
    document.querySelector(".hero").classList.toggle("room-focused",Boolean(current));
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
      config,stage,markers,openProject,onLost:posterMode,onLayout:placeControls
    })).then(controller=>{
      live=controller;
      if(current && !pendingFocus){
        live.go(current,true);
        if(lastDemo)live.applyDemo(lastDemo);
      }
      return live;
    }).catch(error=>{console.warn("工作室已切换到静态视图。",error);posterMode();return null;});
  }
  return {
    async focus(id, instant=false) {
      current=id||""; lastDemo=null;
      const ticket=++sequence;
      document.querySelector(".hero").classList.toggle("room-focused",Boolean(current));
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
