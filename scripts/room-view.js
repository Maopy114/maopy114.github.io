import * as THREE from "three";
import {BakedRoom, loadBaked} from "../assets/vendor/scenecv/baked.js";
import {createWindowView} from "../assets/vendor/scenecv/window-view.js";
import {placeWorkshopObjects} from "./workshop-objects.js";
import {prepareCutaway} from "./models/cutaway.js";
import {studioCamera} from "./room-camera.js";
import {loadVeneer} from "./models/interior.js";

const rad = THREE.MathUtils.degToRad;
const clamp = THREE.MathUtils.clamp;
const vector = (x,y,z) => new THREE.Vector3(x,y,z);
const base = new URL("../assets/scene/", import.meta.url).href;

export async function enterRoom({stage, config, markers, openProject, onLost, onLayout, screenHeightShare}) {
  window.THREE = THREE;
  const canvas = document.createElement("canvas");
  canvas.className = "live-room";
  canvas.setAttribute("aria-hidden","true");
  const gl = canvas.getContext("webgl2",{alpha:false, antialias:true, powerPreference:"high-performance"});
  if (!gl) throw new Error("WebGL 2 unavailable");
  const renderer = new THREE.WebGLRenderer({canvas,context:gl,antialias:true,alpha:false});
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#1e292e");
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  const camera = new THREE.PerspectiveCamera(43,1,.018,120);
  const [data,veneer,windowImage] = await Promise.all([loadBaked(base),loadVeneer(base).catch(()=>null),
    new THREE.TextureLoader().loadAsync(base+"room-window.webp").catch(()=>null)]);
  const room = new BakedRoom(data,{scene,renderer});
  const props = await placeWorkshopObjects(room,scene,config,renderer,veneer);
  const night = await createWindowView({base,view:data.view,win:data.manifest.window,scene,camera,renderer});
  const cutaway=prepareCutaway(scene,room,props,night,windowImage);
  const controls=document.querySelector("#room-reset"),tour=document.querySelector("#room-tour");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const lampColor = new THREE.Color("#849d92").multiplyScalar(.65);
  let lampOn = true;
  function light() { room.update({room:.82,lamp:lampOn ? .94 : .04,tv:lampColor}); props.setLamp(lampOn); }
  light();
  const screen = props.screen.getWorldPosition(vector(0,0,0));
  const panel = props.screen.geometry.parameters;
  const panelWorldHeight = panel.height * props.screen.getWorldScale(vector(0,0,0)).y;
  const paper = props.paper.position.clone().add(vector(0,.006,0));
  const targets = {
    drawing:{at:paper,dir:vector(-.16,.82,.55),marker:paper.clone()},
    sources:{at:screen,marker:screen.clone()},
    board:{at:props.board.position.clone().add(vector(0,.018,0)),dir:vector(-.32,.74,.60),marker:props.board.position.clone().add(vector(0,.016,0))}
  };
  const navigation=studioCamera();
  if(new URLSearchParams(location.search).get("view")==="room")navigation.toggle();
  let width=1,height=1,visible=true,frame=0,lastDraw=0,lost=false;
  let focus="", fly=null, drag=null, hover="", dragging=false;
  const pointers=new Map();let pinch=0,suppressClick=false;
  const point = vector(0,0,0), ndc = new THREE.Vector2(), ray = new THREE.Raycaster();
  const aim=vector(0,0,0);
  const sceneHits=[room.root,...props.pickables,cutaway.display];
  const activeMarker = id=>markers.get(id);

  function poseFor(id) {
    const aspect=width/height;
    if(!targets[id])return navigation.pose(aspect);
    const target=targets[id],at=target.at.clone(),fov=37,half=Math.tan(rad(fov/2));
    if(id==="sources"){
      const dir=props.screen.getWorldDirection(vector(0,0,0));
      const distance=panelWorldHeight/(2*half*screenHeightShare);
      return {at,pos:at.clone().addScaledVector(dir,distance),fov};
    }
    const dir=target.dir.clone().normalize();
    const size=id==="board"?[.216,.170]:[.345,.24];
    const distance=Math.max(size[0]/(2*half*aspect*.91),size[1]/(2*half*.76));
    return {at,pos:at.clone().addScaledVector(dir,distance),fov};
  }
  function poseCamera(pose) {
    camera.position.copy(pose.pos); aim.copy(pose.at); camera.lookAt(aim);
    camera.fov=pose.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  }
  function positionLabels() {
    if(focus) return;
    for(const [id,node] of markers) {
      if(!targets[id]||navigation.overview){node.hidden=true;continue;}
      point.copy(targets[id].marker).project(camera);
      const x=(point.x+1)*.5, y=(1-point.y)*.5;
      node.style.left=(x*100).toFixed(2)+"%"; node.style.top=(y*100).toFixed(2)+"%";
      node.hidden=point.z>1 || point.z<-.99 || x<.045 || x>.955 || y<.1 || y>.91;
    }
  }
  let layoutDirty=true;
  function projectLocal(group,local){
    const v=group.localToWorld(local.clone()).project(camera);
    return [(v.x+1)/2,(1-v.y)/2];
  }
  function inspectionLayout(){
    if(focus==="sources"){
      const a=projectLocal(props.screen,vector(-panel.width/2,panel.height/2,0));
      const b=projectLocal(props.screen,vector(panel.width/2,-panel.height/2,0));
      onLayout({screen:[a,b]});
    }else if(focus==="board"){
      onLayout(Object.fromEntries(Object.entries(props.boardControls).map(([key,p])=>[key,projectLocal(props.board,p)])));
    }else if(focus==="drawing"){
      onLayout(Object.fromEntries(Object.entries(props.paperTargets).map(([key,p])=>[key,projectLocal(props.paper,p)])));
    }
  }
  function paint() {
    cutaway.apply(camera.position);
    renderer.render(scene,camera);
    positionLabels();
    if(layoutDirty&&!fly){
      inspectionLayout();layoutDirty=false;
    }
  }
  function tick(now) {
    frame=0;
    if(lost || document.hidden || !visible) return;
    if(!reduced.matches || fly || dragging) frame=requestAnimationFrame(tick);
    if(!reduced.matches && !fly && now-lastDraw < (dragging ? 15 : 49)) return;
    const dt=Math.min(.09,(now-lastDraw)*.001);
    lastDraw=now;
    if(fly) {
      const t=Math.min(1,(now-fly.start)/fly.duration), e=t*t*(3-2*t);
      camera.position.lerpVectors(fly.from.pos,fly.to.pos,e);
      aim.lerpVectors(fly.from.at,fly.to.at,e);
      camera.lookAt(aim);
      camera.fov=THREE.MathUtils.lerp(fly.from.fov,fly.to.fov,e);
      camera.updateProjectionMatrix(); camera.updateMatrixWorld();
      if(t>=1){const done=fly.done;fly=null;done(true);}
    }
    if(!reduced.matches && !cutaway.display.visible)night?.update(dt);
    paint();
  }
  function wake() {
    if(!frame && !document.hidden && visible && !lost) frame=requestAnimationFrame(tick);
  }
  function resize() {
    layoutDirty=true;
    width=Math.max(1,stage.clientWidth);height=Math.max(1,stage.clientHeight);
    const ratio=Math.min(window.devicePixelRatio || 1,1.4,1450/width,1400/height);
    renderer.setPixelRatio(ratio);
    renderer.setSize(width,height,false);camera.aspect=width/height;
    if(fly) fly.to=poseFor(focus);
    else poseCamera(poseFor(focus));
    positionLabels();wake();
  }
  function go(id, instant=false) {
    if(fly){fly.done(false);fly=null;}
    focus=targets[id]?id:"";
    layoutDirty=true;
    stage.dataset.focus=focus;
    for(const [,node] of markers)node.hidden=Boolean(focus);
    displayHover("");
    const to=poseFor(focus);
    if(instant||reduced.matches||document.hidden||!visible){
      poseCamera(to);paint();return Promise.resolve(true);
    }
    const from={pos:camera.position.clone(),at:aim.clone(),fov:camera.fov};
    return new Promise(done=>{fly={from,to,start:performance.now(),duration:focus?950:790,done};wake();});
  }
  function selectView(reset) {
    if(focus)return;
    if(reset)navigation.reset();else navigation.toggle();
    stage.dataset.view=navigation.overview?"whole":"desk";
    tour.setAttribute("aria-pressed",String(navigation.overview));
    go("");
  }
  function displayHover(name) {
    hover=name;
    stage.dataset.hover=name;
    props.screen.material.emissiveIntensity=name==="sources"?1.08:.94;
    room.highlight(({drawing:"papers",lamp:"lamp"})[name]||null);
    room.U.hiK.value=name?.length ? .66 : 0;
    wake();
  }
  function pick(clientX,clientY) {
    const bounds=stage.getBoundingClientRect();
    ndc.set((clientX-bounds.left)/width*2-1,1-(clientY-bounds.top)/height*2);
    ray.setFromCamera(ndc,camera);
    const hit=ray.intersectObjects(sceneHits,true).find(h=>{
      for(let obj=h.object;obj;obj=obj.parent)if(!obj.visible)return false;
      return true;
    });
    if(!hit)return "";
    const mesh=hit.object;
    for(let p=mesh;p;p=p.parent)if(p.userData.projectId)return p.userData.projectId;
    const mat=mesh.material.name||"";
    if(/^paper_/.test(mat))return "drawing";
    if(/^lamp[.]|^emit[.]lamp/.test(mat))return "lamp";
    const found=room.hotspotAt(hit.point,.006);
    return ({papers:"drawing",lamp:"lamp"})[found]||"";
  }
  function pickOnDesk(x,y) {
    const exact=pick(x,y);
    if(exact||width>=850||navigation.overview)return exact;
    for(const [id,entry] of markers){
      if(entry.hidden)continue;
      const rect=entry.getBoundingClientRect();
      if(x>=rect.left&&x<=rect.right&&y>=rect.top&&y<=rect.bottom)return id;
    }
    return "";
  }
  function steer() {
    if(fly){fly.done(false);fly=null;}
    poseCamera(poseFor(""));paint();wake();
  }
  function fingersApart(){
    const [first,second]=pointers.values();
    return Math.hypot(second.x-first.x,second.y-first.y);
  }
  function handleDown(e) {
    if(focus||e.button!==0||e.target.closest("a,button"))return;
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    stage.setPointerCapture(e.pointerId);
    if(pointers.size===2){pinch=fingersApart();suppressClick=true;return;}
    if(pointers.size!==1)return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY};dragging=false;suppressClick=false;
  }
  function handleMove(e) {
    if(focus)return;
    if(pointers.has(e.pointerId)){
      pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(pointers.size>=2){
        const gap=fingersApart();
        if(gap>4 && pinch>4){navigation.zoom(Math.log(pinch/gap));steer();}
        pinch=gap;return;
      }
      if(!drag || drag.id!==e.pointerId)return;
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      if(!dragging && Math.hypot(dx,dy)<=4)return;
      dragging=true;stage.classList.add("dragging");displayHover("");
      navigation.turn(dx/width*Math.PI*1.52,dy/height*1.98);
      drag.x=e.clientX;drag.y=e.clientY;steer();
    }else if(e.pointerType==="mouse"&&!e.target.closest("a,button")){
      const name=pickOnDesk(e.clientX,e.clientY);
      if(name!==hover)displayHover(name);
    }
  }
  function endPointer(e) {
    if(!pointers.delete(e.pointerId))return;
    if(!dragging&&!suppressClick&&e.type==="pointerup"&&!focus){
      const id=pickOnDesk(e.clientX,e.clientY);
      if(targets[id])openProject(id,activeMarker(id)||stage);
      else if(id==="lamp"){lampOn=!lampOn;light();displayHover("lamp");}
    }
    if(stage.hasPointerCapture(e.pointerId))stage.releasePointerCapture(e.pointerId);
    if(pointers.size===1){
      const [[id,point]]=pointers;drag={id,...point};pinch=0;return;
    }
    drag=null;dragging=false;stage.classList.remove("dragging");
  }
  function keys(e) {
    if(focus||e.target!==stage)return;
    const steps={ArrowLeft:[.23,0],ArrowRight:[-.23,0],ArrowUp:[0,.11],ArrowDown:[0,-.11]};
    if(steps[e.key])navigation.turn(...steps[e.key]);
    else if(["=","+","-"].includes(e.key))navigation.zoom(e.key==="-"?.16:-.16);
    else if(e.key==="Home"){e.preventDefault();selectView(true);return;}
    else return;
    e.preventDefault();steer();
  }
  function wheel(e){
    if(focus)return;
    e.preventDefault();const unit=e.deltaMode===1?16:e.deltaMode===2?height:1;
    navigation.zoom(clamp(e.deltaY*unit*.0014,-.4,.4));steer();
  }
  const aborter=new AbortController(), signal=aborter.signal;
  for(const [event,fn] of [["pointerdown",handleDown],["pointermove",handleMove],["pointerup",endPointer],["pointercancel",endPointer],["keydown",keys],["pointerleave",()=>{if(!drag&&!focus)displayHover("");}]]){
    stage.addEventListener(event,fn,{signal});
  }
  stage.addEventListener("wheel",wheel,{signal,passive:false});
  controls.hidden=false;tour.hidden=false;
  stage.dataset.view=navigation.overview?"whole":"desk";tour.setAttribute("aria-pressed",String(navigation.overview));
  controls.addEventListener("click",()=>selectView(true),{signal});tour.addEventListener("click",()=>selectView(false),{signal});
  for(const [id,node] of markers){
    node.addEventListener("focus",()=>{if(!focus)displayHover(id);},{signal});
    node.addEventListener("blur",()=>{if(!focus)displayHover("");},{signal});
  }
  function applyDemo(detail) {
    if(detail.id!==focus)return;
    if(focus==="board")props.setBoard(detail.powered,detail.brightness);
    if(focus==="drawing")props.markUnit(detail.unit);
    wake();
  }
  reduced.addEventListener("change",wake,{signal});
  document.addEventListener("visibilitychange",wake,{signal});
  const sizeObserver=new ResizeObserver(resize);
  sizeObserver.observe(stage);
  const scrollObserver=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;wake();});
  scrollObserver.observe(stage);
  canvas.addEventListener("webglcontextlost",e=>{
    e.preventDefault();lost=true;
    if(fly){fly.done(false);fly=null;}
    cancelAnimationFrame(frame);aborter.abort();sizeObserver.disconnect();scrollObserver.disconnect();
    canvas.remove();onLost();
  },{once:true});
  stage.insertBefore(canvas,stage.querySelector(".room-tint"));
  resize();
  night?.update(0);
  if(!reduced.matches && !location.hash) {
    const arrival=poseFor("");
    arrival.pos.add(vector(-.23,.045,.09));
    arrival.at.add(vector(-.045,.012,0));
    poseCamera(arrival);
    go("");
  }
  paint();wake();
  stage.dataset.mode="scene";
  return {go,applyDemo};
}
