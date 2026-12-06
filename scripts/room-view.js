import * as THREE from "three";
import {BakedRoom, loadBaked} from "../assets/vendor/scenecv/baked.js";
import {createWindowView} from "../assets/vendor/scenecv/window-view.js";
import {placeWorkshopObjects} from "./workshop-objects.js";
import {loadVeneer} from "./models/interior.js";

const rad = THREE.MathUtils.degToRad;
const clamp = THREE.MathUtils.clamp;
const vector = (x,y,z) => new THREE.Vector3(x,y,z);
const worldUp = vector(0,1,0);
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
  const [data,veneer,wallpaper] = await Promise.all([
    loadBaked(base),loadVeneer(base).catch(()=>null),
    new THREE.ImageLoader().loadAsync(base+"legion-wallpaper.webp").catch(()=>null)
  ]);
  const room = new BakedRoom(data,{scene,renderer});
  const props = placeWorkshopObjects(room,scene,config,renderer,veneer,wallpaper);
  const night = await createWindowView({base,view:data.view,win:data.manifest.window,scene,camera,renderer});
  const controls = document.querySelector("#room-reset");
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
  const baseYaw = -.26, basePitch = -.29;
  let yaw=baseYaw, pitch=basePitch;
  const radius=1.74;
  let width=1,height=1,visible=true,frame=0,lastDraw=0,lost=false;
  let focus="", fly=null, drag=null, hover="", dragging=false;
  let lastPointer=null;
  const point = vector(0,0,0), ndc = new THREE.Vector2(), ray = new THREE.Raycaster();
  const aim=vector(0,0,0);
  const sceneHits=[room.root,...props.pickables];
  const activeMarker = id=>markers.get(id);

  function poseFor(id) {
    const aspect=width/height;
    if(!targets[id]) {
      const at=vector(.055 + .20*Math.sin(yaw),aspect<.95?.955:.982,-1.49);
      const dir=vector(Math.sin(yaw)*Math.cos(pitch),-Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));
      const halfWidth=THREE.MathUtils.lerp(.38,.526,THREE.MathUtils.smoothstep(aspect,.67,1.48));
      const fov=clamp(THREE.MathUtils.radToDeg(2*Math.atan(halfWidth/aspect)),36,84);
      return {at,pos:at.clone().addScaledVector(dir,radius),fov};
    }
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
      if(!targets[id]){node.hidden=true;continue;}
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
    if(!reduced.matches) night?.update(dt);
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
    props.writeScreen(false);
    const to=poseFor(focus);
    if(instant||reduced.matches||document.hidden||!visible){
      poseCamera(to);paint();return Promise.resolve(true);
    }
    const from={pos:camera.position.clone(),at:aim.clone(),fov:camera.fov};
    return new Promise(done=>{fly={from,to,start:performance.now(),duration:focus?950:790,done};wake();});
  }
  function homeView() {
    if(focus) return;
    yaw=baseYaw;pitch=basePitch;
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
    const hit=ray.intersectObjects(sceneHits,true).find(h=>h.object.visible);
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
    if(exact||width>=850)return exact;
    for(const [id,entry] of markers){
      if(entry.hidden)continue;
      const rect=entry.getBoundingClientRect();
      if(x>=rect.left&&x<=rect.right&&y>=rect.top&&y<=rect.bottom)return id;
    }
    return "";
  }
  function handleDown(e) {
    if(focus||e.button!==0||e.target.closest("a,button"))return;
    if(fly){fly.done(false);fly=null;}
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,pitch};
    dragging=false;
    stage.setPointerCapture(e.pointerId);
  }
  function handleMove(e) {
    if(focus)return;
    if(drag && drag.id===e.pointerId){
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      if(Math.hypot(dx,dy)>5)dragging=true;
      if(dragging){
        stage.classList.add("dragging");
        yaw=clamp(drag.yaw-dx/width*1.38,-.66,.70);
        pitch=clamp(drag.pitch-dy/height*.58,-.42,.09);
        poseCamera(poseFor(""));positionLabels();wake();
      }
    } else if(e.pointerType==="mouse"){
      lastPointer=[e.clientX,e.clientY];
      if(e.target.closest("a,button"))return;
      const name=pickOnDesk(...lastPointer);
      if(name!==hover)displayHover(name);
    }
  }
  function endPointer(e) {
    if(!drag||e.pointerId!==drag.id)return;
    if(!dragging && e.type==="pointerup" && !focus){
      const id=pickOnDesk(e.clientX,e.clientY);
      if(targets[id])openProject(id,activeMarker(id)||stage);
      else if(id==="lamp"){lampOn=!lampOn;light();displayHover("lamp");}
    }
    drag=null;dragging=false;stage.classList.remove("dragging");
    if(stage.hasPointerCapture(e.pointerId))stage.releasePointerCapture(e.pointerId);
  }
  function keys(e) {
    if(focus||e.target!==stage || !["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Home"].includes(e.key))return;
    e.preventDefault();
    if(e.key==="Home"){homeView();return;}
    if(fly){fly.done(false);fly=null;}
    if(e.key==="ArrowLeft"||e.key==="ArrowRight")yaw=clamp(yaw+(e.key==="ArrowLeft"?-.12:.12),-.66,.70);
    else pitch=clamp(pitch+(e.key==="ArrowUp"?.07:-.07),-.42,.09);
    poseCamera(poseFor(""));paint();
  }
  const aborter=new AbortController(), signal=aborter.signal;
  for(const [event,fn] of [["pointerdown",handleDown],["pointermove",handleMove],["pointerup",endPointer],["pointercancel",endPointer],["keydown",keys],["pointerleave",()=>{if(!drag&&!focus)displayHover("");}]]){
    stage.addEventListener(event,fn,{signal});
  }
  controls.hidden=false;controls.addEventListener("click",homeView,{signal});
  for(const [id,node] of markers){
    node.addEventListener("focus",()=>{if(!focus)displayHover(id);},{signal});
    node.addEventListener("blur",()=>{if(!focus)displayHover("");},{signal});
  }
  function applyDemo(detail) {
    if(detail.id!==focus)return;
    if(focus==="board")props.setBoard(detail.powered,detail.brightness);
    if(focus==="drawing")props.markUnit(detail.unit);
    if(focus==="sources")props.writeScreen(true);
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
    canvas.remove();controls.hidden=true;onLost();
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
