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
  for(const link of document.querySelectorAll('.topbar a[href="#workbench"]'))
    link.addEventListener("click",()=>document.querySelector("#room-reset").click());
  const markers=new Map(),browser=document.querySelector("#crt-browser");
  const hint=document.querySelector("#object-hint"),{items,state}=window.Studio;
  let hovered="";
  function onHover(id){
    hovered=id;
    const labels={door:stage.dataset.view==="whole"?"从门口回到室内":"从门口看全屋",record:state.record?"暂停雨声唱片":"播放雨声唱片",lamp:state.lamp?"关闭工作灯":"打开工作灯",roomLight:state.roomLight?"关闭室内照明":"打开室内照明"};
    hint.textContent=labels[id]||items[id]?.label||"";hint.hidden=!hint.textContent||Boolean(current);
  }
  function environment(){
    stage.dataset.deskLight=state.lamp?"on":"off";stage.dataset.roomLight=state.roomLight?"on":"off";
  }
  document.addEventListener("studio-change",()=>{environment();onHover(hovered);});environment();
  const pads=new Map([...document.querySelectorAll("[data-on-object]")].map(el=>[el.dataset.onObject,el]));
  const referenceFrame=[1000,700];
  const screenHeightShare=.75;
  const stillPoints={
    board:{power:[.344079,.876450],start:[.439834,.830156],end:[.599564,.752932]},
    drawing:{"TK-01":[.277045,.529820],"SM-101":[.472058,.437187],"P-02":[.641724,.356595]}
  };
  function placeControls(points) {
    const w=stage.clientWidth,h=stage.clientHeight;
    if(points.pads){
      for(const [id,[x1,y1,x2,y2]] of Object.entries(points.pads)){
        const el=id==="glass"?document.querySelector("#station-glass"):document.querySelector('[data-pad="'+CSS.escape(id)+'"]');
        if(el)Object.assign(el.style,{left:((x1+x2)*50)+"%",top:((y1+y2)*50)+"%",width:((x2-x1)*100)+"%",height:((y2-y1)*100)+"%"});
      }return;
    }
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
      // The still uses the same face-on camera and height as the live 16:10 LCD.
      const halfWidth=screenHeightShare*h*(16/10)/(2*w),halfHeight=screenHeightShare/2;
      placeControls({screen:[[.5-halfWidth,.5-halfHeight],[.5+halfWidth,.5+halfHeight]]});
    }else if(items[current]?.dir){
      const key=current==="model"&&state.roof?"model-open":current==="cabinet"&&state.drawer>=0?"drawer-"+state.drawer:current;
      const lookup=window.StudioPicks?.screens[key];if(!lookup)return;
      const fit=Math.min(w/1000,h/700),dw=fit*1000,dh=fit*700;
      const rects={};for(const [id,r] of Object.entries(lookup))rects[id]=r.map((v,i)=>i%2?((h-dh)/2+v*dh)/h:((w-dw)/2+v*dw)/w);
      placeControls({pads:rects});
    }else if(stillPoints[current]){
      const scale=Math.min(w/referenceFrame[0],h/referenceFrame[1]),dw=referenceFrame[0]*scale,dh=referenceFrame[1]*scale;
      const fitted=Object.fromEntries(Object.entries(stillPoints[current]).map(([k,[x,y]])=>[k,[(w-dw+2*x*dw)/(2*w),(h-dh+2*y*dh)/(2*h)]]));
      placeControls(fitted);
    }
  }
  let stillRoom=null, live=null, current="", fallback=false, loading=null, pendingFocus=0, sequence=0, lastDemo=null;
  document.addEventListener("workshop-demo",event=>{
    if(event.detail.id!==current)return;
    lastDemo=event.detail;
    live?.applyDemo(lastDemo);
  });
  for(const item of Object.values(items)){
    const a=document.createElement(item.href?"a":"button");a.className="object-entry";a.hidden=true;
    if(item.href)a.href=item.href;else a.type="button";
    a.dataset.projectLink=item.id;a.setAttribute("aria-label",({sources:"打开个人简历",drawing:"打开工程图纸",board:"打开开发板"})[item.id]||item.label);
    a.addEventListener("click",e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();openProject(item.id,a);});
    a.addEventListener("focus",()=>onHover(item.id));a.addEventListener("blur",()=>onHover(""));
    rack.append(a);markers.set(item.id,a);
  }
  document.addEventListener("studio-pad-layout",()=>{if(live)live.layout();else if(current)placeStillControls();});
  function placePosterShape(marker,shape,w,h,dw,dh) {
    const xs=shape.map(([x])=>(w-dw)/2+x*dw),ys=shape.map(([,y])=>(h-dh)/2+y*dh);
    const left=Math.min(...xs),top=Math.min(...ys),right=Math.max(...xs),bottom=Math.max(...ys);
    marker.style.left=(left+right)/2+"px";marker.style.top=(top+bottom)/2+"px";
    marker.style.setProperty("--poster-width",right-left+"px");
    marker.style.setProperty("--poster-height",bottom-top+"px");
    const polygon=xs.map((x,i)=>(100*(x-left)/(right-left))+"% "+(100*(ys[i]-top)/(bottom-top))+"%");
    marker.style.setProperty("--poster-shape","polygon("+polygon.join(",")+")");
  }
  function placeFallback() {
    if(stillRoom){
      if(current&&stillRoom.active)placeStillControls();
      stillRoom.place();return;
    }
    placeDesk();
  }
  function placeDesk() {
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
      const shape=project.posterShape?.[phone?"phone":narrow?"portrait":"desk"];
      if(shape)placePosterShape(marker,shape,w,h,dw,dh);
      marker.hidden=Boolean(current)||px<12||px>w-12||py<10||py>h-10;
    }
  }
  function posterMode() {
    live=null;fallback=true;stage.dataset.mode="poster";stage.dataset.focus="";stage.dataset.hover="";
    stillRoom ||= window.createStillRoom(stage,markers,placeDesk,openProject,onHover);
    stillRoom.setFocus(current);
    document.querySelector(".hero").classList.toggle("room-focused",Boolean(current));
    placeFallback();
  }
  const sizeObserver=new ResizeObserver(placeFallback);sizeObserver.observe(stage);
  picture.addEventListener("load",placeFallback);placeFallback();
  if(location.protocol==="file:") {
    const legacy=document.createElement("script");legacy.src="assets/vendor/three.min.js";document.head.append(legacy);
    posterMode();
  } else {
    stage.dataset.mode="loading";
    loading=import("./room-view.js").then(module=>module.enterRoom({
      config,stage,markers,openProject,onLost:posterMode,onLayout:placeControls,onHover,screenHeightShare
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
    view(id){if(live)live.view(id);else stillRoom?.view(id);},
    async focus(id, instant=false) {
      current=id||""; lastDemo=null;onHover("");
      stillRoom?.setFocus(current);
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
